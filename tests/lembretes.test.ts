// Lembretes ao líder num Postgres real (mesmo banco descartável de tests/isolamento.test.ts).

import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Aviso, DadosAparelho, Resultado } from "../lib/avisos/push";
import { criarDb, type Db } from "../lib/db/conexao";
import { contextoPorSlug, naIgreja, type ContextoIgreja } from "../lib/db/contexto";
import { adicionarDoCatalogo, adicionarItem, criarCulto, criarCultosDoMes, definirResponsavel, moverItem, obterCulto, podeMontarRepertorio, removerItem } from "../lib/db/cultos";
import { escalar, escalaDoCulto, minhaPessoa, proximasEscalas, responderEscala } from "../lib/db/escalas";
import { aparelhosDoUsuario, esquecerAparelho, proximaEscalaDoUsuario, registrarAparelho } from "../lib/db/lembretes";
import { aparelhos, igrejas, lembretes, membros, musicas, user } from "../lib/db/schema";
import { SemPermissao } from "../lib/dominio/permissoes";
import { enviarLembretes } from "../lib/tarefas/lembretes";

const urlAdmin = process.env.TEST_DATABASE_URL_ADMIN;
const SENHA_APP = process.env.TEST_APP_SENHA ?? "senha-dos-testes";
const banco = urlAdmin ? new URL(urlAdmin) : null;
const seguro = banco !== null && banco.pathname.replace("/", "").endsWith("_teste");

describe.skipIf(!seguro)("lembretes ao líder (Postgres real)", () => {
  let admin: Db;
  let app: Db;
  let lider: ContextoIgreja;
  let cantora: ContextoIgreja;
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
    outra = (await contextoPorSlug(app, "bruno", "igreja-b"))!;
  });

  afterAll(async () => {
    await (admin as unknown as { $client: { end(): Promise<void> } })?.$client.end();
    await (app as unknown as { $client: { end(): Promise<void> } })?.$client.end();
  });

  const aparelho = (n: string): DadosAparelho => ({ endpoint: `https://fcm.googleapis.com/fcm/send/${n}`, p256dh: "BAAA", auth: "AAAA" });
  /** Roda a tarefa do dia guardando o que sairia para cada aparelho. */
  async function rodar(hoje: string, resultado: Resultado = "entregue") {
    const saiu: { para: string; aviso: Aviso }[] = [];
    const total = await enviarLembretes(app, hoje, async (a, aviso) => {
      saiu.push({ para: a.endpoint.split("/").pop()!, aviso });
      return resultado;
    });
    return { saiu, total };
  }

  it("abre os domingos do mês sem responsável e sem duplicar", async () => {
    const dias = [{ data: "2027-01-10", ocasiao: "Primícias" }, { data: "2027-01-17", ocasiao: "" }];
    await expect(criarCultosDoMes(app, cantora, dias)).rejects.toThrow(SemPermissao);
    expect(await criarCultosDoMes(app, lider, dias)).toBe(2);
    expect(await criarCultosDoMes(app, lider, [...dias, { data: "2027-01-24" }])).toBe(1);
    const lista = await proximasEscalas(app, lider, "2027-01-01");
    expect(lista.map((c) => [c.data, c.nome, c.responsavelId])).toEqual([
      ["2027-01-10", "Primícias", null], ["2027-01-17", "Culto de domingo", null], ["2027-01-24", "Culto de domingo", null],
    ]);
  });

  it("aparelho é de uma conta só e ninguém vê o de outra", async () => {
    await registrarAparelho(app, "ana", aparelho("emprestado"));
    await registrarAparelho(app, "carla", aparelho("emprestado"));
    await registrarAparelho(app, "carla", aparelho("carla"));
    expect(await aparelhosDoUsuario(app, "ana")).toEqual([]);
    expect(await aparelhosDoUsuario(app, "carla")).toHaveLength(2);
    expect(await naIgreja(app, lider, (tx) => tx.select().from(aparelhos))).toEqual([]);
    await esquecerAparelho(app, "ana", aparelho("carla").endpoint);
    await esquecerAparelho(app, "carla", aparelho("emprestado").endpoint);
    expect(await aparelhosDoUsuario(app, "carla")).toEqual([aparelho("carla")]);
    await expect(app.insert(aparelhos).values({ usuarioId: "ana", ...aparelho("x") })).rejects.toThrow();
  });

  it("lembra a líder escalada uma vez por etapa e para quando há músicas", async () => {
    const [culto] = await proximasEscalas(app, lider, "2027-01-10", 1);
    const carla = (await minhaPessoa(app, cantora))!;
    expect((await rodar("2026-12-27")).saiu).toEqual([]); // ninguém lidera ainda
    await escalar(app, lider, culto.id, carla.id, "Ministro");
    expect((await rodar("2026-12-19")).saiu).toEqual([]); // 22 dias: cedo

    const primeira = await rodar("2026-12-27"); // 14 dias
    expect(primeira.saiu).toHaveLength(1);
    expect(primeira.saiu[0]).toMatchObject({ para: "carla", aviso: { caminho: `/igreja-a/cultos/${culto.id}/sugestoes` } });
    expect((await rodar("2026-12-27")).saiu).toEqual([]);
    expect((await rodar("2026-12-28")).saiu).toEqual([]);
    expect((await proximasEscalas(app, lider, "2027-01-10", 1))[0].lembradoEm).toBeInstanceOf(Date);

    // Falhou: tenta de novo no dia seguinte, sem perder a etapa.
    expect((await rodar("2027-01-03", "falhou")).total).toEqual({ enviados: 0, falhas: 1 });
    expect((await rodar("2027-01-04")).total).toEqual({ enviados: 1, falhas: 0 });

    // A líder tem papel de cantora e mesmo assim escolhe as músicas deste culto.
    const ms = await admin.insert(musicas).values(["Um", "Dois"].map((titulo) => ({ igrejaId: lider.igrejaId, titulo }))).returning();
    for (const m of ms) await adicionarItem(app, cantora, culto.id, { musicaId: m.id });
    expect((await rodar("2027-01-07")).saiu[0].aviso.corpo).toContain("Só 2 músicas");
    const { criada } = await adicionarDoCatalogo(app, cantora, culto.id, { titulo: "Nova", artista: "Banda", bpm: null, linkAudio: null, capaUrl: null } as never);
    expect(criada).toBe(true);
    expect((await proximasEscalas(app, lider, "2027-01-10", 1))[0].musicas).toBe(3);
    // Com as músicas escolhidas, o lembrete do líder para e vale o aviso de escala.
    expect((await rodar("2027-01-09")).saiu.map((x) => x.aviso.titulo)).toEqual(["Amanhã você está na escala"]);
    const itens = (await obterCulto(app, cantora, culto.id))!.itens;
    await moverItem(app, cantora, itens[1].id, "subir");
    await removerItem(app, cantora, itens[0].id);
  });

  it("liderar um culto não libera os outros, e quem recusa deixa de liderar", async () => {
    const [, segundo] = await proximasEscalas(app, lider, "2027-01-10");
    const carla = (await minhaPessoa(app, cantora))!;
    const [m] = await admin.select().from(musicas).limit(1);
    await expect(adicionarItem(app, cantora, segundo.id, { musicaId: m.id })).rejects.toThrow(SemPermissao);
    await escalar(app, lider, segundo.id, carla.id, "Ministro");
    expect(await podeMontarRepertorio(app, cantora, segundo.id)).toBe(true);
    const [e] = await escalaDoCulto(app, cantora, segundo.id);
    await responderEscala(app, cantora, e.id, "recusado");
    expect(await podeMontarRepertorio(app, cantora, segundo.id)).toBe(false);
    // O primeiro culto ainda está com 2 músicas e é lembrado; o segundo, não.
    expect((await rodar("2027-01-10")).saiu.map((x) => x.aviso.marca)).not.toContain(`musicas:${segundo.id}`);
  });

  it("sem líder na escala, lembra quem está à frente; aparelho que sumiu é apagado", async () => {
    const [, , terceiro] = await proximasEscalas(app, lider, "2027-01-10");
    const carla = (await minhaPessoa(app, cantora))!;
    await definirResponsavel(app, lider, terceiro.id, carla.id);
    expect((await rodar("2027-01-17", "expirado")).saiu).toHaveLength(1);
    expect(await aparelhosDoUsuario(app, "carla")).toEqual([]);
    expect((await rodar("2027-01-17")).saiu).toEqual([]);
  });

  it("igrejas isoladas: cada líder recebe só do seu culto e não vê lembretes da outra", async () => {
    await registrarAparelho(app, "bruno", aparelho("bruno"));
    await minhaPessoa(app, outra);
    await criarCulto(app, outra, { data: "2027-03-07" }); // quem cria fica à frente
    const { saiu } = await rodar("2027-03-01");
    expect(saiu.map((s) => s.para)).toEqual(["bruno"]);
    expect(saiu[0].aviso.caminho).toContain("/igreja-b/");
    const vistos = await naIgreja(app, outra, (tx) => tx.select().from(lembretes));
    expect(vistos).toHaveLength(1);
    await expect(naIgreja(app, outra, (tx) => tx.insert(lembretes).values({ ...vistos[0], id: undefined, igrejaId: lider.igrejaId, etapa: 3 }))).rejects.toThrow();
  });

  it("avisa quem está na escala uma vez por etapa, junta as funções e respeita a recusa", async () => {
    await registrarAparelho(app, "carla", aparelho("carla"));
    await criarCultosDoMes(app, lider, [{ data: "2027-04-04", ocasiao: "Santa Ceia" }]);
    const [culto] = await proximasEscalas(app, lider, "2027-04-01", 1);
    const carla = (await minhaPessoa(app, cantora))!;
    await escalar(app, lider, culto.id, carla.id, "Violão");
    await escalar(app, lider, culto.id, carla.id, "Vocal");
    expect(await proximaEscalaDoUsuario(app, "carla", "2027-03-20")).toMatchObject({ cultoId: culto.id, aConfirmar: true });
    expect(await proximaEscalaDoUsuario(app, "bruno", "2027-03-20")).toBeNull();

    expect((await rodar("2027-03-27")).saiu).toEqual([]); // 8 dias
    const { saiu } = await rodar("2027-03-28");
    expect(saiu).toHaveLength(1);
    expect(saiu[0]).toMatchObject({ para: "carla", aviso: { caminho: `/igreja-a/cultos/${culto.id}` } });
    expect(saiu[0].aviso.corpo).toContain("Vocal e Violão");
    expect((await rodar("2027-03-29")).saiu).toEqual([]);
    // O aviso de escala não conta como lembrete do líder na tela.
    expect((await proximasEscalas(app, lider, "2027-04-01", 1))[0].lembradoEm).toBeNull();

    for (const e of await escalaDoCulto(app, cantora, culto.id)) await responderEscala(app, cantora, e.id, "recusado");
    expect((await rodar("2027-04-03")).saiu).toEqual([]);
  });
});
