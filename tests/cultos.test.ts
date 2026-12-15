// Cultos: montagem, histórico e isolamento entre igrejas, num Postgres real.
// Mesmo banco descartável de tests/isolamento.test.ts (nome terminando em "_teste").

import { eq, sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { criarDb, type Db } from "../lib/db/conexao";
import { contextoPorSlug, type ContextoIgreja } from "../lib/db/contexto";
import {
  adicionarDoCatalogo,
  adicionarItem,
  ajustarItem,
  apagarCulto,
  CultoImportado,
  criarCulto,
  definirArquivoCulto,
  historicoDaMusica,
  itensPrincipais,
  listarCultos,
  moverItem,
  obterCulto,
  obterPalco,
  removerItem,
  resumoDeUso,
} from "../lib/db/cultos";
import { cultoItens, cultos, igrejas, membros, musicas, musicaPartes, user } from "../lib/db/schema";
import { SemPermissao } from "../lib/dominio/permissoes";

const urlAdmin = process.env.TEST_DATABASE_URL_ADMIN;
const SENHA_APP = process.env.TEST_APP_SENHA ?? "senha-dos-testes";
const banco = urlAdmin ? new URL(urlAdmin) : null;
const seguro = banco !== null && banco.pathname.replace("/", "").endsWith("_teste");

describe.skipIf(!seguro)("cultos (Postgres real)", () => {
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

  it("monta um culto: cria, adiciona, ajusta tom, reordena e remove", async () => {
    const culto = await criarCulto(app, ctxA, { data: "2026-12-20", nome: "Culto de domingo" });
    expect(culto.igrejaId).toBe(ctxA.igrejaId);

    const i1 = await adicionarItem(app, ctxA, culto.id, { musicaId: musicaA1, tom: "d", cantor: "Ana" });
    const i2 = await adicionarItem(app, ctxA, culto.id, { musicaId: musicaA2 });
    expect([i1.posicao, i2.posicao]).toEqual([1, 2]);
    expect(i1).toMatchObject({ tom: "D", cantor: "Ana", tituloRegistrado: "Primeira da A", fonte: "setlist" });

    // RF-15: o cantor também ajusta o tom do item.
    await ajustarItem(app, ctxCantorA, i2.id, { tom: "Eb", cantor: "Carla" });
    await moverItem(app, ctxA, i2.id, "subir");
    let visto = await obterCulto(app, ctxA, culto.id);
    expect(itensPrincipais(visto!.itens).map((i) => [i.tituloRegistrado, i.tom])).toEqual([
      ["Segunda da A", "Eb"],
      ["Primeira da A", "D"],
    ]);

    await removerItem(app, ctxA, i2.id);
    visto = await obterCulto(app, ctxA, culto.id);
    expect(visto!.itens.map((i) => i.tituloRegistrado)).toEqual(["Primeira da A"]);
  });

  it("histórico e resumo de uso contam só a própria igreja", async () => {
    expect((await historicoDaMusica(app, ctxA, musicaA1)).map((u) => u.nome)).toEqual(["Culto de domingo"]);
    expect((await resumoDeUso(app, ctxA)).get(musicaA1)).toEqual({ vezes: 1, ultima: "2026-12-20" });
    expect(await historicoDaMusica(app, ctxB, musicaA1)).toEqual([]);
    expect((await resumoDeUso(app, ctxB)).size).toBe(0);
  });

  it("outra igreja não vê, não lê e não altera os cultos", async () => {
    const [culto] = await listarCultos(app, ctxA);
    expect(await listarCultos(app, ctxB)).toEqual([]);
    expect(await obterCulto(app, ctxB, culto.id)).toBeNull();
    await expect(adicionarItem(app, ctxB, culto.id, { musicaId: musicaB })).rejects.toThrow(/não encontrad/);
    await expect(ajustarItem(app, ctxB, culto.itens[0].id, { tom: "C" })).rejects.toThrow(/não encontrad/);
    await expect(removerItem(app, ctxB, culto.itens[0].id)).rejects.toThrow(/não encontrad/);
    const forjado: ContextoIgreja = { ...ctxA, usuarioId: "bruno", papel: "administrador" };
    expect(await listarCultos(app, forjado)).toEqual([]);
    await expect(criarCulto(app, forjado, { data: "2026-12-27", nome: "Invasão" })).rejects.toThrow();
    const [{ total }] = await admin.select({ total: sql<number>`count(*)::int` }).from(cultos);
    expect(total).toBe(1);
  });

  it("não usa música de outra igreja no culto", async () => {
    const [culto] = await listarCultos(app, ctxA);
    await expect(adicionarItem(app, ctxA, culto.id, { musicaId: musicaB })).rejects.toThrow(/Música não encontrada/);
    const [{ total }] = await admin.select({ total: sql<number>`count(*)::int` }).from(cultoItens);
    expect(total).toBe(1);
  });

  it("respeita os papéis", async () => {
    const [culto] = await listarCultos(app, ctxA);
    await expect(criarCulto(app, ctxCantorA, { data: "2026-12-27", nome: "X" })).rejects.toBeInstanceOf(SemPermissao);
    await expect(adicionarItem(app, ctxCantorA, culto.id, { musicaId: musicaA2 })).rejects.toBeInstanceOf(SemPermissao);
    await expect(ajustarItem(app, ctxLeitorA, culto.itens[0].id, { tom: "C" })).rejects.toBeInstanceOf(SemPermissao);
    await expect(criarCulto(app, ctxA, { data: "20/12", nome: "Data errada" })).rejects.toThrow(/data/i);
    await expect(adicionarItem(app, ctxA, culto.id, { musicaId: musicaA2, tom: "H" })).rejects.toThrow(/Tom inválido/);
  });

  it("palco permite leitura pelo papel leitor e isola culto, letras e partes por igreja", async () => {
    const culto = await criarCulto(app, ctxA, { data: "2026-12-27", nome: "Culto de teste do palco" });
    const primeiro = await adicionarItem(app, ctxA, culto.id, { musicaId: musicaA1, tom: "G" });
    await adicionarItem(app, ctxA, culto.id, { musicaId: musicaA2, tom: "D" });
    const repeticao = await adicionarItem(app, ctxA, culto.id, { musicaId: musicaA1, tom: "A" });
    await admin.insert(musicaPartes).values({ igrejaId: ctxA.igrejaId, musicaId: musicaA1, ordem: 1, titulo: "Entrada", conteudo: "1 5 6m 4" });
    await admin.update(musicas).set({ letra: "Letra de teste da igreja A" }).where(eq(musicas.id, musicaA1));
    const palco = await obterPalco(app, ctxLeitorA, culto.id);
    expect(palco?.ordem.map((item) => item.tomCombinado)).toEqual(["G", "D", "A"]);
    expect(palco?.ordem[0]).toMatchObject({
      id: primeiro.id,
      musica: { letra: "Letra de teste da igreja A", partes: [{ conteudo: "1 5 6m 4" }] },
    });
    expect(palco?.ordem[2].id).toBe(repeticao.id);
    expect(await obterPalco(app, ctxB, culto.id)).toBeNull();
    expect(await obterPalco(app, { ...ctxA, usuarioId: ctxB.usuarioId }, culto.id)).toBeNull();
  });

  it("arquiva um culto por vez, exclui o duplicado do histórico e restaura o repertório intacto", async () => {
    const data = "2027-01-03";
    const ativo = await criarCulto(app, ctxA, { data, nome: "Culto da manhã" });
    const duplicado = await criarCulto(app, ctxA, { data, nome: "Ficha duplicada" });
    const item = await adicionarItem(app, ctxA, duplicado.id, { musicaId: musicaA1, tom: "D" });
    const resumoInicial = (await resumoDeUso(app, ctxA)).get(musicaA1)!;

    await expect(definirArquivoCulto(app, ctxLeitorA, duplicado.id, true)).rejects.toBeInstanceOf(SemPermissao);
    await expect(listarCultos(app, ctxLeitorA, true)).rejects.toBeInstanceOf(SemPermissao);
    await expect(definirArquivoCulto(app, ctxB, duplicado.id, true)).rejects.toThrow(/não encontrado/);
    await expect(definirArquivoCulto(app, { ...ctxA, usuarioId: ctxB.usuarioId }, duplicado.id, true)).rejects.toThrow(/não encontrado/);
    await definirArquivoCulto(app, ctxA, duplicado.id, true);
    expect((await listarCultos(app, ctxLeitorA)).filter((culto) => culto.data === data).map((culto) => culto.id)).toEqual([ativo.id]);
    expect(await listarCultos(app, ctxB, true)).toEqual([]);
    expect((await listarCultos(app, ctxA, true)).map((culto) => culto.id)).toEqual([duplicado.id]);
    expect(await obterPalco(app, ctxA, duplicado.id)).toBeNull();
    expect((await historicoDaMusica(app, ctxA, musicaA1)).some((uso) => uso.cultoId === duplicado.id)).toBe(false);
    expect((await resumoDeUso(app, ctxA)).get(musicaA1)?.vezes).toBe(resumoInicial.vezes - 1);
    await expect(ajustarItem(app, ctxA, item.id, { tom: "E" })).rejects.toThrow(/Culto não encontrado/);
    await expect(adicionarItem(app, ctxA, duplicado.id, { musicaId: musicaA2 })).rejects.toThrow(/Culto não encontrado/);

    await definirArquivoCulto(app, ctxA, duplicado.id, false);
    expect(await listarCultos(app, ctxA, true)).toEqual([]);
    expect((await obterCulto(app, ctxA, duplicado.id))?.itens).toMatchObject([{ id: item.id, tom: "D" }]);
    expect((await resumoDeUso(app, ctxA)).get(musicaA1)).toEqual(resumoInicial);
  });

  it("Novo culto sem nome usa a ocasião ou o dia da semana", async () => {
    const semNome = await criarCulto(app, ctxA, { data: "2026-12-23", nome: "" });
    expect(semNome.nome).toBe("Culto de quarta");
    const ceia = await criarCulto(app, ctxA, { data: "2026-12-27", ocasiao: "Santa Ceia" });
    expect(ceia.nome).toBe("Santa Ceia");
    await definirArquivoCulto(app, ctxA, semNome.id, true);
    await definirArquivoCulto(app, ctxA, ceia.id, true);
  });

  it("um toque na busca: reaproveita a ficha da igreja ou cria com o catálogo, isolado por igreja", async () => {
    const culto = await criarCulto(app, ctxA, { data: "2027-01-03" });
    const faixa = { titulo: "Da B", artista: "Banda Sintética", bpm: 72, linkAudio: "https://www.deezer.com/track/1", capaUrl: null };

    // "Da B" existe só na igreja B: na A vira ficha nova, sem tocar na da B.
    const r1 = await adicionarDoCatalogo(app, ctxA, culto.id, faixa);
    expect(r1.criada).toBe(true);
    expect(r1.musicaId).not.toBe(musicaB);
    expect(r1.item).toMatchObject({ posicao: 1, tituloRegistrado: "Da B", fonte: "setlist" });

    // Mesma faixa de novo (com "(Ao Vivo)" e sem acento): reaproveita a ficha criada.
    const r2 = await adicionarDoCatalogo(app, ctxA, culto.id, { ...faixa, titulo: "Da B (Ao Vivo)" });
    expect(r2).toMatchObject({ criada: false, musicaId: r1.musicaId });
    expect(r2.item.posicao).toBe(2);

    // Ficha antiga sem artista também é reaproveitada pelo título.
    const r3 = await adicionarDoCatalogo(app, ctxA, culto.id, {
      ...faixa,
      titulo: "Primeira da A",
      artista: "Qualquer",
      letra: { texto: "Letra sintética automática", fonte: "LRCLIB" },
      linkVideo: "https://www.youtube.com/watch?v=abcdefghijk",
    });
    expect(r3).toMatchObject({ criada: false, musicaId: musicaA1 });
    // Ficha existente: o vídeo vazio é completado; a letra que a equipe já tinha não é sobrescrita.
    const [a1] = await admin.select().from(musicas).where(eq(musicas.id, musicaA1));
    expect(a1).toMatchObject({ letra: "Letra de teste da igreja A", letraFonte: null, linkVideo: "https://www.youtube.com/watch?v=abcdefghijk" });
    // Ficha sem letra (a criada acima) recebe a letra automática marcada com a fonte.
    await adicionarDoCatalogo(app, ctxA, culto.id, { ...faixa, letra: { texto: "Letra sintética automática", fonte: "LRCLIB" } });
    const [criada] = await admin.select().from(musicas).where(eq(musicas.id, r1.musicaId));
    expect(criada).toMatchObject({ letra: "Letra sintética automática", letraFonte: "LRCLIB" });

    const [{ fichasB }] = await admin
      .select({ fichasB: sql<number>`count(*)::int` })
      .from(musicas)
      .where(eq(musicas.igrejaId, ctxB.igrejaId));
    expect(fichasB).toBe(1);

    // Outra igreja, papéis sem montar_culto e culto arquivado são recusados.
    await expect(adicionarDoCatalogo(app, ctxB, culto.id, faixa)).rejects.toThrow(/não encontrad/);
    await expect(adicionarDoCatalogo(app, ctxCantorA, culto.id, faixa)).rejects.toBeInstanceOf(SemPermissao);
    await expect(adicionarDoCatalogo(app, ctxLeitorA, culto.id, faixa)).rejects.toBeInstanceOf(SemPermissao);
    await definirArquivoCulto(app, ctxA, culto.id, true);
    await expect(adicionarDoCatalogo(app, ctxA, culto.id, { ...faixa, titulo: "Nova" })).rejects.toThrow(/não encontrad/);
    const [{ novas }] = await admin
      .select({ novas: sql<number>`count(*)::int` })
      .from(musicas)
      .where(eq(musicas.titulo, "Nova"));
    expect(novas).toBe(0);
  });

  it("apaga de vez culto criado no app; protege importado, outra igreja e papéis", async () => {
    const culto = await criarCulto(app, ctxA, { data: "2027-02-07" });
    await adicionarItem(app, ctxA, culto.id, { musicaId: musicaA1 });
    await expect(apagarCulto(app, ctxB, culto.id)).rejects.toThrow(/não encontrad/);
    await expect(apagarCulto(app, ctxCantorA, culto.id)).rejects.toBeInstanceOf(SemPermissao);
    await expect(apagarCulto(app, ctxLeitorA, culto.id)).rejects.toBeInstanceOf(SemPermissao);
    expect(await obterCulto(app, ctxA, culto.id)).not.toBeNull();

    await apagarCulto(app, ctxA, culto.id);
    expect(await obterCulto(app, ctxA, culto.id)).toBeNull();
    const [{ itens }] = await admin
      .select({ itens: sql<number>`count(*)::int` })
      .from(cultoItens)
      .where(eq(cultoItens.cultoId, culto.id));
    expect(itens).toBe(0);
    const [{ fichas }] = await admin.select({ fichas: sql<number>`count(*)::int` }).from(musicas).where(eq(musicas.id, musicaA1));
    expect(fichas).toBe(1);

    const importado = await criarCulto(app, ctxA, { data: "2027-02-14" });
    await admin.update(cultos).set({ chaveImportacao: "doc-sintetico" }).where(eq(cultos.id, importado.id));
    await expect(apagarCulto(app, ctxA, importado.id)).rejects.toBeInstanceOf(CultoImportado);
  });
});
