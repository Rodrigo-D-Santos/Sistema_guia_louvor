// Prova, num Postgres de verdade, que uma igreja não enxerga nem altera dados de outra:
// tanto pelo filtro do código quanto pela barreira do banco (RLS).
//
// Precisa de TEST_DATABASE_URL_ADMIN apontando para um banco DESCARTÁVEL cujo nome
// termina em "_teste" (o schema dele é apagado e recriado a cada execução).

import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { manterBancoAtivo } from "../lib/db/atividade";
import { criarDb, type Db } from "../lib/db/conexao";
import { contextoPorSlug, igrejasDoUsuario, naIgreja, type ContextoIgreja } from "../lib/db/contexto";
import { criarMusica, listarMusicas, obterMusica } from "../lib/db/musicas";
import { igrejas, membros, musicaPartes, musicas, user } from "../lib/db/schema";
import { SemPermissao } from "../lib/dominio/permissoes";

const urlAdmin = process.env.TEST_DATABASE_URL_ADMIN;
// A senha do papel tomguia_app vale para o servidor inteiro do Postgres: use a mesma do .env.local.
const SENHA_APP = process.env.TEST_APP_SENHA ?? "senha-dos-testes";

const banco = urlAdmin ? new URL(urlAdmin) : null;
const seguro = banco !== null && banco.pathname.replace("/", "").endsWith("_teste");

describe.skipIf(!seguro)("isolamento entre igrejas (Postgres real)", () => {
  let admin: Db;
  let app: Db;
  let ctxA: ContextoIgreja;
  let ctxB: ContextoIgreja;
  let ctxCantorA: ContextoIgreja;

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

    const [a, b] = await admin
      .insert(igrejas)
      .values([
        { slug: "igreja-a", nome: "Igreja A" },
        { slug: "igreja-b", nome: "Igreja B" },
      ])
      .returning();
    await admin.insert(user).values([
      { id: "ana", name: "Ana", email: "ana@exemplo.com" },
      { id: "bruno", name: "Bruno", email: "bruno@exemplo.com" },
      { id: "carla", name: "Carla", email: "carla@exemplo.com" },
    ]);
    await admin.insert(membros).values([
      { igrejaId: a.id, usuarioId: "ana", papel: "administrador" },
      { igrejaId: b.id, usuarioId: "bruno", papel: "musico" },
      { igrejaId: a.id, usuarioId: "carla", papel: "cantor" },
    ]);
    await admin.insert(musicas).values([
      { igrejaId: a.id, titulo: "Só da igreja A" },
      { igrejaId: b.id, titulo: "Só da igreja B" },
    ]);

    ctxA = (await contextoPorSlug(app, "ana", "igreja-a"))!;
    ctxB = (await contextoPorSlug(app, "bruno", "igreja-b"))!;
    ctxCantorA = (await contextoPorSlug(app, "carla", "igreja-a"))!;
  });

  afterAll(async () => {
    await (admin as unknown as { $client: { end(): Promise<void> } })?.$client.end();
    await (app as unknown as { $client: { end(): Promise<void> } })?.$client.end();
  });

  it("a consulta agendada roda com o usuário do app e não enxerga igreja nenhuma", async () => {
    expect(await manterBancoAtivo(app)).toBe(0);
    expect(await manterBancoAtivo(admin)).toBe(2);
  });

  it("monta o contexto só para quem é membro", async () => {
    expect(ctxA).toMatchObject({ igrejaSlug: "igreja-a", papel: "administrador" });
    expect(await contextoPorSlug(app, "ana", "igreja-b")).toBeNull();
    expect(await contextoPorSlug(app, "ana", "nao-existe")).toBeNull();
  });

  it("lista só as igrejas do usuário", async () => {
    expect((await igrejasDoUsuario(app, "ana")).map((i) => i.slug)).toEqual(["igreja-a"]);
    expect((await igrejasDoUsuario(app, "bruno")).map((i) => i.slug)).toEqual(["igreja-b"]);
  });

  it("cada igreja vê só as próprias músicas", async () => {
    expect((await listarMusicas(app, ctxA)).map((m) => m.titulo)).toEqual(["Só da igreja A"]);
    expect((await listarMusicas(app, ctxB)).map((m) => m.titulo)).toEqual(["Só da igreja B"]);
  });

  it("o banco barra mesmo sem filtro no código (RLS)", async () => {
    const semFiltro = await naIgreja(app, ctxA, (tx) => tx.select().from(musicas));
    expect(semFiltro.map((m) => m.titulo)).toEqual(["Só da igreja A"]);
  });

  it("sem contexto, o usuário da aplicação não enxerga nada", async () => {
    expect(await app.select().from(musicas)).toEqual([]);
    expect(await app.select().from(igrejas)).toEqual([]);
  });

  it("contexto forjado (Ana fingindo estar na igreja B) não lê nem grava", async () => {
    const forjado: ContextoIgreja = { ...ctxB, usuarioId: "ana", papel: "administrador" };
    expect(await listarMusicas(app, forjado)).toEqual([]);
    await expect(criarMusica(app, forjado, { titulo: "Invasão" })).rejects.toThrow();
    const daB = await admin.select().from(musicas).where(sql`titulo = 'Invasão'`);
    expect(daB).toEqual([]);
  });

  it("não grava linha de outra igreja dentro do próprio contexto", async () => {
    await expect(
      naIgreja(app, ctxA, (tx) => tx.insert(musicas).values({ igrejaId: ctxB.igrejaId, titulo: "Vazou?" })),
    ).rejects.toThrow();
  });

  it("a tela da música só abre música da própria igreja, com as partes em ordem", async () => {
    const [daA] = await admin.select().from(musicas).where(sql`titulo = 'Só da igreja A'`);
    await admin.insert(musicaPartes).values([
      { igrejaId: daA.igrejaId, musicaId: daA.id, ordem: 2, titulo: "Refrão", conteudo: "| 4 - 5 |" },
      { igrejaId: daA.igrejaId, musicaId: daA.id, ordem: 1, titulo: "Verso", conteudo: "| 1 - 5/3 |(2x)" },
    ]);
    const vista = await obterMusica(app, ctxA, daA.id);
    expect(vista?.titulo).toBe("Só da igreja A");
    expect(vista?.partes.map((p) => p.titulo)).toEqual(["Verso", "Refrão"]);
    expect(await obterMusica(app, ctxB, daA.id)).toBeNull();
    const forjado: ContextoIgreja = { ...ctxB, usuarioId: "ana", papel: "administrador" };
    expect(await obterMusica(app, forjado, daA.id)).toBeNull();
    expect(await obterMusica(app, ctxA, "nao-e-uuid")).toBeNull();
  });

  it("criar música respeita o papel", async () => {
    const criada = await criarMusica(app, ctxA, { titulo: "Nova da A", tomOriginal: "eb", bpm: "70" });
    expect(criada).toMatchObject({ igrejaId: ctxA.igrejaId, tomOriginal: "Eb", bpm: 70, criadoPor: "ana" });
    await expect(criarMusica(app, ctxCantorA, { titulo: "Cantor não cadastra" })).rejects.toBeInstanceOf(SemPermissao);
  });
});
