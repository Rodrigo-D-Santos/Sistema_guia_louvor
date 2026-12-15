// Pessoas que cantam e tons habituais (SPEC-0002), num Postgres real.
// Mesmo banco descartável de tests/isolamento.test.ts (nome terminando em "_teste").

import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { criarDb, type Db } from "../lib/db/conexao";
import { contextoPorSlug, type ContextoIgreja } from "../lib/db/contexto";
import { adicionarItem, ajustarItem, criarCulto } from "../lib/db/cultos";
import { criarPessoa, definirTomHabitual, listarPessoas, tonsDasPessoas } from "../lib/db/pessoas";
import { igrejas, membros, musicas, user } from "../lib/db/schema";
import { SemPermissao } from "../lib/dominio/permissoes";
import { chaveTons } from "../lib/dominio/tons-pessoa";

const urlAdmin = process.env.TEST_DATABASE_URL_ADMIN;
const SENHA_APP = process.env.TEST_APP_SENHA ?? "senha-dos-testes";
const banco = urlAdmin ? new URL(urlAdmin) : null;
const seguro = banco !== null && banco.pathname.replace("/", "").endsWith("_teste");

describe.skipIf(!seguro)("pessoas e tons habituais (Postgres real)", () => {
  let admin: Db;
  let app: Db;
  let ctxA: ContextoIgreja;
  let ctxB: ContextoIgreja;
  let ctxCantorA: ContextoIgreja;
  let ctxLeitorA: ContextoIgreja;
  let musicaA: string;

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
      { id: "bruno", name: "Bruno", email: "bruno@exemplo.com" },
      { id: "carla", name: "Carla", email: "carla@exemplo.com" },
      { id: "davi", name: "Davi", email: "davi@exemplo.com" },
    ]);
    await admin.insert(membros).values([
      { igrejaId: a.id, usuarioId: "ana", papel: "lider" },
      { igrejaId: b.id, usuarioId: "bruno", papel: "administrador" },
      { igrejaId: a.id, usuarioId: "carla", papel: "cantor" },
      { igrejaId: a.id, usuarioId: "davi", papel: "leitor" },
    ]);
    [{ id: musicaA }] = await admin.insert(musicas).values({ igrejaId: a.id, titulo: "Canção de teste" }).returning();
    ctxA = (await contextoPorSlug(app, "ana", "igreja-a"))!;
    ctxB = (await contextoPorSlug(app, "bruno", "igreja-b"))!;
    ctxCantorA = (await contextoPorSlug(app, "carla", "igreja-a"))!;
    ctxLeitorA = (await contextoPorSlug(app, "davi", "igreja-a"))!;
  });

  afterAll(async () => {
    await (admin as unknown as { $client: { end(): Promise<void> } })?.$client.end();
    await (app as unknown as { $client: { end(): Promise<void> } })?.$client.end();
  });

  it("cadastra pessoas sem duplicar nomes e isola por igreja", async () => {
    const lia = await criarPessoa(app, ctxA, " Lia ");
    expect(lia.nome).toBe("Lia");
    expect((await criarPessoa(app, ctxA, "lia")).id).toBe(lia.id);
    // Quem tem acesso à igreja (menos leitor) já entra na lista, ligado à conta.
    const lista = await listarPessoas(app, ctxA);
    expect(lista.map((p) => [p.nome, p.usuarioId])).toEqual([["Ana", "ana"], ["Carla", "carla"], ["Lia", null]]);
    expect((await listarPessoas(app, ctxB)).map((p) => p.nome)).toEqual(["Bruno"]);
    await expect(criarPessoa(app, ctxCantorA, "Outra")).rejects.toBeInstanceOf(SemPermissao);
    await expect(criarPessoa(app, ctxLeitorA, "Outra")).rejects.toBeInstanceOf(SemPermissao);
  });

  it("primeiro tom vira o habitual, que volta sugerido e só muda por ação explícita", async () => {
    const lia = (await listarPessoas(app, ctxA)).find((p) => p.nome === "Lia")!;
    const c1 = await criarCulto(app, ctxA, { data: "2026-11-01" });
    const i1 = await adicionarItem(app, ctxA, c1.id, { musicaId: musicaA });
    await ajustarItem(app, ctxCantorA, i1.id, { pessoaId: lia.id, tom: "E" });

    // Culto seguinte: escolher a pessoa sem tom traz o habitual.
    const c2 = await criarCulto(app, ctxA, { data: "2026-11-08" });
    const i2 = await adicionarItem(app, ctxA, c2.id, { musicaId: musicaA });
    const sugerido = await ajustarItem(app, ctxA, i2.id, { pessoaId: lia.id });
    expect(sugerido).toMatchObject({ tom: "E", cantor: "Lia", pessoaId: lia.id });

    // Cantar uma vez em D não muda o habitual.
    await ajustarItem(app, ctxA, i2.id, { pessoaId: lia.id, tom: "D" });
    let tons = (await tonsDasPessoas(app, ctxA, [musicaA])).get(chaveTons(lia.id, musicaA))!;
    expect(tons.habitual).toBe("E");
    expect(tons.historico.map((v) => [v.tom, v.data])).toEqual([["D", "2026-11-08"], ["E", "2026-11-01"]]);
    expect(tons.frequencia).toEqual([{ tom: "D", vezes: 1 }, { tom: "E", vezes: 1 }].sort((a, b) => b.vezes - a.vezes));

    // O culto em edição fica fora do histórico.
    tons = (await tonsDasPessoas(app, ctxA, [musicaA], c2.id)).get(chaveTons(lia.id, musicaA))!;
    expect(tons.historico.map((v) => v.tom)).toEqual(["E"]);

    // Mudança explícita guarda o anterior.
    await definirTomHabitual(app, ctxCantorA, lia.id, musicaA, "D");
    tons = (await tonsDasPessoas(app, ctxA, [musicaA])).get(chaveTons(lia.id, musicaA))!;
    expect([tons.habitual, tons.anterior]).toEqual(["D", "E"]);
    await expect(definirTomHabitual(app, ctxLeitorA, lia.id, musicaA, "C")).rejects.toBeInstanceOf(SemPermissao);
  });

  it("itens antigos com o mesmo nome em texto entram no histórico", async () => {
    const c = await criarCulto(app, ctxA, { data: "2026-10-01" });
    await adicionarItem(app, ctxA, c.id, { musicaId: musicaA, tom: "C", cantor: "lia" });
    const lia = (await listarPessoas(app, ctxA)).find((p) => p.nome === "Lia")!;
    const tons = (await tonsDasPessoas(app, ctxA, [musicaA])).get(chaveTons(lia.id, musicaA))!;
    expect(tons.historico.at(-1)).toMatchObject({ tom: "C", data: "2026-10-01" });
  });

  it("outra igreja não usa nem enxerga a pessoa", async () => {
    const lia = (await listarPessoas(app, ctxA)).find((p) => p.nome === "Lia")!;
    const cB = await criarCulto(app, ctxB, { data: "2026-11-01" });
    const [{ id: musicaB }] = await admin.insert(musicas).values({ igrejaId: ctxB.igrejaId, titulo: "Da B" }).returning();
    const iB = await adicionarItem(app, ctxB, cB.id, { musicaId: musicaB });
    await expect(ajustarItem(app, ctxB, iB.id, { pessoaId: lia.id, tom: "E" })).rejects.toThrow();
    await expect(definirTomHabitual(app, ctxB, lia.id, musicaA, "E")).rejects.toThrow();
    expect((await tonsDasPessoas(app, ctxB, [musicaA])).size).toBe(0);
  });
});
