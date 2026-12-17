// Escalas num Postgres real (mesmo banco descartável de tests/isolamento.test.ts).

import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { criarDb, type Db } from "../lib/db/conexao";
import { contextoPorSlug, type ContextoIgreja } from "../lib/db/contexto";
import { criarCulto, NaoEncontrado } from "../lib/db/cultos";
import {
  definirFuncoes,
  escalaDoCulto,
  ausencias,
  escalar,
  marcarIndisponivel,
  minhaPessoa,
  removerIndisponibilidade,
  proximasEscalas,
  responderEscala,
  tirarDaEscala,
  tirarFuncaoDaEscala,
  vezesNoMes,
} from "../lib/db/escalas";
import { criarPessoa, listarPessoas } from "../lib/db/pessoas";
import { igrejas, membros, user } from "../lib/db/schema";
import { SemPermissao } from "../lib/dominio/permissoes";

const urlAdmin = process.env.TEST_DATABASE_URL_ADMIN;
const SENHA_APP = process.env.TEST_APP_SENHA ?? "senha-dos-testes";
const banco = urlAdmin ? new URL(urlAdmin) : null;
const seguro = banco !== null && banco.pathname.replace("/", "").endsWith("_teste");

describe.skipIf(!seguro)("escalas (Postgres real)", () => {
  let admin: Db;
  let app: Db;
  let lider: ContextoIgreja;
  let cantora: ContextoIgreja;
  let leitor: ContextoIgreja;
  let outra: ContextoIgreja;

  beforeAll(async () => {
    admin = criarDb(urlAdmin!);
    await admin.execute(sql`drop schema if exists public cascade`);
    await admin.execute(sql`drop schema if exists drizzle cascade`);
    await admin.execute(sql`create schema public`);
    await migrate(admin, { migrationsFolder: "drizzle" });
    await admin.execute(sql.raw(`alter role tomguia_app with login password '${SENHA_APP}'`));
    const urlApp = new URL(urlAdmin!);
    urlApp.username = "tomguia_app";
    urlApp.password = SENHA_APP;
    app = criarDb(urlApp.toString());

    const [a, b] = await admin.insert(igrejas).values([
      { slug: "igreja-a", nome: "Igreja A" },
      { slug: "igreja-b", nome: "Igreja B" },
    ]).returning();
    await admin.insert(user).values([
      { id: "ana", name: "Ana", email: "ana@exemplo.com" },
      { id: "carla", name: "Carla", email: "carla@exemplo.com" },
      { id: "davi", name: "Davi", email: "davi@exemplo.com" },
      { id: "bruno", name: "Bruno", email: "bruno@exemplo.com" },
    ]);
    await admin.insert(membros).values([
      { igrejaId: a.id, usuarioId: "ana", papel: "lider" },
      { igrejaId: a.id, usuarioId: "carla", papel: "cantor" },
      { igrejaId: a.id, usuarioId: "davi", papel: "leitor" },
      { igrejaId: b.id, usuarioId: "bruno", papel: "administrador" },
    ]);
    lider = (await contextoPorSlug(app, "ana", "igreja-a"))!;
    cantora = (await contextoPorSlug(app, "carla", "igreja-a"))!;
    leitor = (await contextoPorSlug(app, "davi", "igreja-a"))!;
    outra = (await contextoPorSlug(app, "bruno", "igreja-b"))!;
  });

  afterAll(async () => {
    await (admin as unknown as { $client: { end(): Promise<void> } })?.$client.end();
    await (app as unknown as { $client: { end(): Promise<void> } })?.$client.end();
  });

  it("cada pessoa marca as próprias funções; o líder marca as de qualquer um", async () => {
    const carla = (await minhaPessoa(app, cantora))!;
    expect(carla.nome).toBe("Carla");
    expect((await definirFuncoes(app, cantora, carla.id, ["Violão", "Vocal"])).funcoes).toEqual(["Vocal", "Violão"]);
    const rui = await criarPessoa(app, lider, "Rui");
    await expect(definirFuncoes(app, cantora, rui.id, ["Bateria"])).rejects.toBeInstanceOf(SemPermissao);
    expect((await definirFuncoes(app, lider, rui.id, ["Bateria"])).funcoes).toEqual(["Bateria"]);
    await expect(definirFuncoes(app, lider, rui.id, ["Gaita"])).rejects.toThrow();
    expect(await minhaPessoa(app, leitor)).toBeNull();
    await expect(definirFuncoes(app, outra, rui.id, ["Baixo"])).rejects.toBeInstanceOf(NaoEncontrado);
  });

  it("líder monta a escala; a pessoa confirma ou avisa que não pode", async () => {
    const culto = await criarCulto(app, lider, { data: "2027-01-10", nome: "Culto de domingo", ocasiao: "", observacoes: "" });
    const [, carla, rui] = await listarPessoas(app, lider);
    await escalar(app, lider, culto.id, carla.id, "Vocal");
    await escalar(app, lider, culto.id, carla.id, "Vocal");
    await escalar(app, lider, culto.id, rui.id, "Bateria");
    await expect(escalar(app, cantora, culto.id, rui.id, "Baixo")).rejects.toBeInstanceOf(SemPermissao);
    await expect(escalar(app, lider, culto.id, rui.id, "Gaita")).rejects.toThrow();
    await expect(escalar(app, outra, culto.id, rui.id, "Baixo")).rejects.toBeInstanceOf(NaoEncontrado);

    const vista = await escalaDoCulto(app, cantora, culto.id);
    expect(vista.map((i) => [i.nome, i.funcao, i.status, i.minha])).toEqual([
      ["Carla", "Vocal", "pendente", true],
      ["Rui", "Bateria", "pendente", false],
    ]);
    const minha = vista.find((i) => i.minha)!;
    const doRui = vista.find((i) => !i.minha)!;
    await responderEscala(app, cantora, minha.id, "confirmado");
    await expect(responderEscala(app, cantora, doRui.id, "recusado")).rejects.toBeInstanceOf(SemPermissao);
    await responderEscala(app, lider, doRui.id, "recusado");
    expect((await escalaDoCulto(app, leitor, culto.id)).map((i) => i.status)).toEqual(["confirmado", "recusado"]);
    expect(await escalaDoCulto(app, outra, culto.id)).toEqual([]);

    const outro = await criarCulto(app, lider, { data: "2027-01-17", nome: "Outro domingo", ocasiao: "", observacoes: "" });
    await escalar(app, lider, outro.id, carla.id, "Ministro");
    expect((await vezesNoMes(app, lider, "2027-01-02")).get(carla.id)).toBe(2);
    const proximas = await proximasEscalas(app, leitor, "2027-01-01");
    expect(proximas.map((c) => [c.data, c.escala.length])).toEqual([["2027-01-10", 2], ["2027-01-17", 1]]);
    expect(await proximasEscalas(app, outra, "2027-01-01")).toEqual([]);
    expect((await proximasEscalas(app, leitor, "2027-01-01", 50, "2027-01-15")).map((c) => c.data)).toEqual(["2027-01-10"]);

    await expect(tirarDaEscala(app, cantora, doRui.id)).rejects.toBeInstanceOf(SemPermissao);
    await tirarDaEscala(app, lider, doRui.id);
    expect((await escalaDoCulto(app, lider, culto.id)).map((i) => i.nome)).toEqual(["Carla"]);

    // Mais de uma pessoa na mesma função; tirar a função inteira do culto.
    await escalar(app, lider, culto.id, rui.id, "Vocal");
    expect((await escalaDoCulto(app, lider, culto.id)).filter((i) => i.funcao === "Vocal")).toHaveLength(2);
    await expect(tirarFuncaoDaEscala(app, cantora, culto.id, "Vocal")).rejects.toBeInstanceOf(SemPermissao);
    await tirarFuncaoDaEscala(app, outra, culto.id, "Vocal");
    expect(await escalaDoCulto(app, lider, culto.id)).toHaveLength(2);
    await tirarFuncaoDaEscala(app, lider, culto.id, "Vocal");
    expect(await escalaDoCulto(app, lider, culto.id)).toEqual([]);
  });

  it("a pessoa marca dias em que não pode; o líder vê ao escalar", async () => {
    const carla = (await minhaPessoa(app, cantora))!;
    const rui = (await listarPessoas(app, lider)).find((p) => p.nome === "Rui")!;
    await marcarIndisponivel(app, cantora, carla.id, { inicio: "2027-02-14", motivo: "viagem" });
    await marcarIndisponivel(app, cantora, carla.id, { inicio: "2027-03-01", fim: "2027-03-10" });
    await expect(marcarIndisponivel(app, cantora, rui.id, { inicio: "2027-02-14" })).rejects.toBeInstanceOf(SemPermissao);
    await expect(marcarIndisponivel(app, cantora, carla.id, { inicio: "2027-03-10", fim: "2027-03-01" })).rejects.toThrow();
    await marcarIndisponivel(app, lider, rui.id, { inicio: "2027-02-14" });

    const fev = await ausencias(app, lider, "2027-02-01", "2027-02-28");
    expect(fev.map((a) => [a.nome, a.inicio, a.motivo])).toEqual([["Carla", "2027-02-14", "viagem"], ["Rui", "2027-02-14", null]]);
    expect(await ausencias(app, outra, "2027-01-01", "2027-12-31")).toEqual([]);
    expect((await ausencias(app, cantora, "2027-01-01", "2027-12-31", carla.id))).toHaveLength(2);

    const culto = await criarCulto(app, lider, { data: "2027-03-05", nome: "Culto no período", ocasiao: "", observacoes: "" });
    await escalar(app, lider, culto.id, carla.id, "Vocal");
    await escalar(app, lider, culto.id, rui.id, "Baixo");
    const escala = await escalaDoCulto(app, lider, culto.id);
    expect(escala.map((i) => [i.nome, i.indisponivel])).toEqual([["Carla", true], ["Rui", false]]);

    const [primeira] = await ausencias(app, cantora, "2027-02-01", "2027-02-28", carla.id);
    await expect(removerIndisponibilidade(app, leitor, primeira.id)).rejects.toBeInstanceOf(SemPermissao);
    await removerIndisponibilidade(app, cantora, primeira.id);
    expect(await ausencias(app, lider, "2027-02-14", "2027-02-14")).toHaveLength(1);
  });
});
