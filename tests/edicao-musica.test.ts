// Edição de música (dados, letra, cifra, partes em graus): papéis e isolamento entre igrejas.

import { eq, sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { criarDb, type Db } from "../lib/db/conexao";
import { contextoPorSlug, type ContextoIgreja } from "../lib/db/contexto";
import {
  definirSituacao,
  criarMusicaDoCatalogo,
  criarParte,
  editarLetra,
  editarMusica,
  listarMusicas,
  musicasSemVideo,
  obterMusica,
  preencherLetraAutomatica,
  preencherVideoAutomatico,
  removerParte,
  salvarParte,
} from "../lib/db/musicas";
import { igrejas, membros, musicaPartes, musicas, user } from "../lib/db/schema";
import { SemPermissao } from "../lib/dominio/permissoes";

const urlAdmin = process.env.TEST_DATABASE_URL_ADMIN;
const SENHA_APP = process.env.TEST_APP_SENHA ?? "senha-dos-testes";
const banco = urlAdmin ? new URL(urlAdmin) : null;
const seguro = banco !== null && banco.pathname.replace("/", "").endsWith("_teste");

describe.skipIf(!seguro)("edição de música (Postgres real)", () => {
  let admin: Db;
  let app: Db;
  let ctxA: ContextoIgreja;
  let ctxB: ContextoIgreja;
  let ctxCantorA: ContextoIgreja;
  let ctxLeitorA: ContextoIgreja;
  let musicaA1: string;
  let musicaA2: string;
  let musicaB: string;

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
      { id: "davi", name: "Davi", email: "davi@exemplo.com" },
    ]);
    await admin.insert(membros).values([
      { igrejaId: a.id, usuarioId: "ana", papel: "lider" },
      { igrejaId: b.id, usuarioId: "bruno", papel: "administrador" },
      { igrejaId: a.id, usuarioId: "carla", papel: "cantor" },
      { igrejaId: a.id, usuarioId: "davi", papel: "leitor" },
    ]);
    const ms = await admin
      .insert(musicas)
      .values([
        { igrejaId: a.id, titulo: "Primeira da A" },
        { igrejaId: a.id, titulo: "Segunda da A" },
        { igrejaId: b.id, titulo: "Da B" },
      ])
      .returning();
    [musicaA1, musicaA2, musicaB] = ms.map((m) => m.id);

    ctxA = (await contextoPorSlug(app, "ana", "igreja-a"))!;
    ctxB = (await contextoPorSlug(app, "bruno", "igreja-b"))!;
    ctxCantorA = (await contextoPorSlug(app, "carla", "igreja-a"))!;
    ctxLeitorA = (await contextoPorSlug(app, "davi", "igreja-a"))!;
  });

  afterAll(async () => {
    await (admin as unknown as { $client: { end(): Promise<void> } })?.$client.end();
    await (app as unknown as { $client: { end(): Promise<void> } })?.$client.end();
  });

  it("líder edita dados, cifra, links e partes", async () => {
    await editarMusica(app, ctxA, musicaA1, {
      titulo: "Primeira da A (ao vivo)",
      tomOriginal: "g",
      cifra: "G  D\nLetra",
      tomCifra: "G",
      linkVideo: "https://youtu.be/abc",
    });
    const p1 = await criarParte(app, ctxA, musicaA1, { titulo: "Verso", conteudo: "| 1 - 5 |" });
    const p2 = await criarParte(app, ctxA, musicaA1, { titulo: "Refrão", conteudo: "| 4 |" });
    expect([p1.ordem, p2.ordem]).toEqual([1, 2]);
    await salvarParte(app, ctxA, p2.id, { titulo: "Refrão", conteudo: "| 4 - 5 |" });
    await removerParte(app, ctxA, p1.id);
    const m = await obterMusica(app, ctxA, musicaA1);
    expect(m).toMatchObject({ titulo: "Primeira da A (ao vivo)", tomOriginal: "G", tomCifra: "G", linkVideo: "https://youtu.be/abc" });
    expect(m!.partes.map((p) => p.conteudo)).toEqual(["| 4 - 5 |"]);
  });

  it("cantor edita a letra, mas não os dados; leitor não edita nada", async () => {
    await editarLetra(app, ctxCantorA, musicaA1, "Linha 1\nLinha 2");
    expect((await obterMusica(app, ctxA, musicaA1))!.letra).toBe("Linha 1\nLinha 2");
    await expect(editarMusica(app, ctxCantorA, musicaA1, { titulo: "X" })).rejects.toBeInstanceOf(SemPermissao);
    await expect(editarLetra(app, ctxLeitorA, musicaA1, "x")).rejects.toBeInstanceOf(SemPermissao);
  });

  it("marca a situação do arranjo com quem e quando; cantor e outra igreja não marcam", async () => {
    expect((await obterMusica(app, ctxA, musicaA2))!.situacao).toBe("nao_tirada");
    await definirSituacao(app, ctxA, musicaA2, "em_andamento");
    const m = await obterMusica(app, ctxA, musicaA2);
    expect(m).toMatchObject({ situacao: "em_andamento", situacaoPor: ctxA.usuarioId });
    expect(m!.situacaoEm).toBeInstanceOf(Date);
    await expect(definirSituacao(app, ctxA, musicaA2, "pronta")).rejects.toThrow();
    await expect(definirSituacao(app, ctxCantorA, musicaA2, "tirada")).rejects.toBeInstanceOf(SemPermissao);
    await expect(definirSituacao(app, ctxB, musicaA2, "tirada")).rejects.toThrow(/não encontrada/);
  });

  it("recusa link que não é http(s)", async () => {
    await expect(editarMusica(app, ctxA, musicaA2, { titulo: "Segunda", linkVideo: "javascript:alert(1)" })).rejects.toThrow(/Link inválido/);
  });

  it("outra igreja não edita música, letra nem partes", async () => {
    const [parte] = await admin.select().from(musicaPartes).where(eq(musicaPartes.musicaId, musicaA1));
    await expect(editarMusica(app, ctxB, musicaA1, { titulo: "Invadida" })).rejects.toThrow(/não encontrada/);
    await expect(editarLetra(app, ctxB, musicaA1, "x")).rejects.toThrow(/não encontrada/);
    await expect(criarParte(app, ctxB, musicaA1, { titulo: "X" })).rejects.toThrow(/não encontrada/);
    await expect(salvarParte(app, ctxB, parte.id, { titulo: "X" })).rejects.toThrow(/não encontrada/);
    await expect(removerParte(app, ctxB, parte.id)).rejects.toThrow(/não encontrada/);
    const forjado: ContextoIgreja = { ...ctxA, usuarioId: "bruno", papel: "administrador" };
    await expect(editarMusica(app, forjado, musicaA1, { titulo: "Invadida" })).rejects.toThrow();
    const [m] = await admin.select().from(musicas).where(eq(musicas.id, musicaA1));
    expect(m.titulo).toBe("Primeira da A (ao vivo)");
    const [{ total }] = await admin.select({ total: sql<number>`count(*)::int` }).from(musicaPartes);
    expect(total).toBe(1);
  });

  it("importa do catálogo só na própria igreja e só com permissão", async () => {
    const dados = {
      titulo: "Do catálogo",
      artista: "Banda",
      bpm: 72,
      linkAudio: "https://www.deezer.com/track/1",
      capaUrl: "https://cdn-images.dzcdn.net/x.jpg",
    };
    const criada = await criarMusicaDoCatalogo(app, ctxA, dados);
    expect(criada).toMatchObject({ igrejaId: ctxA.igrejaId, titulo: "Do catálogo", bpm: 72, linkAudio: dados.linkAudio });
    expect((await listarMusicas(app, ctxB)).map((m) => m.titulo)).not.toContain("Do catálogo");
    await expect(criarMusicaDoCatalogo(app, ctxCantorA, dados)).rejects.toBeInstanceOf(SemPermissao);
  });

  it("letra automática: marca a fonte, nunca sobrescreve, some ao revisar e respeita igreja e papel", async () => {
    const dados = { titulo: "Canção Automática", artista: "Banda Sintética", bpm: null, linkAudio: "https://www.deezer.com/track/9", capaUrl: null };
    const com = await criarMusicaDoCatalogo(app, ctxA, { ...dados, letra: { texto: "Linha sintética um\nLinha sintética dois", fonte: "LRCLIB" } });
    expect(com).toMatchObject({ letraFonte: "LRCLIB" });
    expect(await preencherLetraAutomatica(app, ctxA, com.id, "Outra letra sintética qualquer", "LRCLIB")).toBe(false);

    const sem = await criarMusicaDoCatalogo(app, ctxA, { ...dados, titulo: "Sem Letra" });
    expect(sem.letra).toBeNull();
    await expect(preencherLetraAutomatica(app, ctxB, sem.id, "Letra sintética de invasão", "LRCLIB")).rejects.toThrow(/não encontrada/);
    await expect(preencherLetraAutomatica(app, ctxLeitorA, sem.id, "Letra sintética", "LRCLIB")).rejects.toBeInstanceOf(SemPermissao);
    expect(await preencherLetraAutomatica(app, ctxCantorA, sem.id, "Letra sintética nova", "LRCLIB")).toBe(true);
    expect((await obterMusica(app, ctxA, sem.id))?.letraFonte).toBe("LRCLIB");

    await editarLetra(app, ctxCantorA, sem.id, "Letra sintética revisada");
    expect(await obterMusica(app, ctxA, sem.id)).toMatchObject({ letra: "Letra sintética revisada", letraFonte: null });
  });

  it("vídeo automático: lista só as sem vídeo da própria igreja, nunca sobrescreve e exige permissão", async () => {
    const { total, lote } = await musicasSemVideo(app, ctxA, 50);
    expect(lote.map((m) => m.id)).not.toContain(musicaA1); // já tem vídeo colado
    expect(lote.map((m) => m.id)).not.toContain(musicaB);
    expect(total).toBe(lote.length);
    const alvo = lote[0].id;
    const link = "https://www.youtube.com/watch?v=abcdefghijk";
    await expect(preencherVideoAutomatico(app, ctxB, alvo, link)).rejects.toThrow(/não encontrada/);
    await expect(preencherVideoAutomatico(app, ctxCantorA, alvo, link)).rejects.toBeInstanceOf(SemPermissao);
    await expect(musicasSemVideo(app, ctxLeitorA, 10)).rejects.toBeInstanceOf(SemPermissao);
    await expect(preencherVideoAutomatico(app, ctxA, alvo, "javascript:alert(1)")).rejects.toThrow(/inválido/);
    expect(await preencherVideoAutomatico(app, ctxA, alvo, link)).toBe(true);
    expect(await preencherVideoAutomatico(app, ctxA, musicaA1, link)).toBe(false);
    expect((await obterMusica(app, ctxA, musicaA1))!.linkVideo).toBe("https://youtu.be/abc");
    expect((await musicasSemVideo(app, ctxA, 50)).total).toBe(total - 1);
  });
});
