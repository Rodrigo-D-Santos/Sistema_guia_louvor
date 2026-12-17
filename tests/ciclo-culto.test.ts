// Ciclo do culto: responsável, duplicar, encerrar com tons tocados e histórico, num Postgres real.
// Mesmo banco descartável dos outros testes (nome terminando em "_teste").

import { eq, sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { criarDb, type Db } from "../lib/db/conexao";
import { contextoPorSlug, type ContextoIgreja } from "../lib/db/contexto";
import {
  adicionarItem,
  ajustarItem,
  criarCulto,
  CultoEncerrado,
  definirResponsavel,
  duplicarCulto,
  encerrarCulto,
  moverItem,
  NaoEncontrado,
  obterCulto,
  obterPalco,
  reabrirCulto,
  removerItem,
} from "../lib/db/cultos";
import { editarMusica } from "../lib/db/musicas";
import { criarPessoa, listarPessoas, tonsDasPessoas } from "../lib/db/pessoas";
import { igrejas, membros, musicas, user } from "../lib/db/schema";
import { chaveTons } from "../lib/dominio/tons-pessoa";
import { sugestoesDeHabitual } from "../lib/dominio/ciclo-culto";
import { SemPermissao } from "../lib/dominio/permissoes";

const urlAdmin = process.env.TEST_DATABASE_URL_ADMIN;
const SENHA_APP = process.env.TEST_APP_SENHA ?? "senha-dos-testes";
const banco = urlAdmin ? new URL(urlAdmin) : null;
const seguro = banco !== null && banco.pathname.replace("/", "").endsWith("_teste");

describe.skipIf(!seguro)("ciclo do culto (Postgres real)", () => {
  let admin: Db;
  let app: Db;
  let ctxA: ContextoIgreja;
  let ctxAdminA: ContextoIgreja;
  let ctxB: ContextoIgreja;
  let ctxCantorA: ContextoIgreja;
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
      { id: "edu", name: "Edu", email: "edu@exemplo.com" },
    ]);
    await admin.insert(membros).values([
      { igrejaId: a.id, usuarioId: "ana", papel: "lider" },
      { igrejaId: a.id, usuarioId: "edu", papel: "administrador" },
      { igrejaId: b.id, usuarioId: "bruno", papel: "administrador" },
      { igrejaId: a.id, usuarioId: "carla", papel: "cantor" },
    ]);
    const [m] = await admin.insert(musicas).values({ igrejaId: a.id, titulo: "Música da A", tomOriginal: "D" }).returning();
    musicaA = m.id;
    ctxA = (await contextoPorSlug(app, "ana", "igreja-a"))!;
    ctxAdminA = (await contextoPorSlug(app, "edu", "igreja-a"))!;
    ctxB = (await contextoPorSlug(app, "bruno", "igreja-b"))!;
    ctxCantorA = (await contextoPorSlug(app, "carla", "igreja-a"))!;
    await listarPessoas(app, ctxA); // inclui os membros como pessoas
  });

  afterAll(async () => {
    await (admin as unknown as { $client: { end(): Promise<void> } })?.$client.end();
    await (app as unknown as { $client: { end(): Promise<void> } })?.$client.end();
  });

  it("quem cria o culto fica como responsável, e o líder pode trocar (só por pessoa da igreja)", async () => {
    const culto = await criarCulto(app, ctxA, { data: "2027-01-03" });
    const ana = (await listarPessoas(app, ctxA)).find((p) => p.nome === "Ana")!;
    expect(culto.responsavelId).toBe(ana.id);

    const carla = (await listarPessoas(app, ctxA)).find((p) => p.nome === "Carla")!;
    await definirResponsavel(app, ctxA, culto.id, carla.id);
    expect((await obterCulto(app, ctxA, culto.id))!.responsavelId).toBe(carla.id);

    const bruno = (await listarPessoas(app, ctxB)).find((p) => p.nome === "Bruno")!;
    await expect(definirResponsavel(app, ctxA, culto.id, bruno.id)).rejects.toBeInstanceOf(NaoEncontrado);
    await expect(definirResponsavel(app, ctxB, culto.id, null)).rejects.toBeInstanceOf(NaoEncontrado);
    await expect(definirResponsavel(app, ctxCantorA, culto.id, null)).rejects.toBeInstanceOf(SemPermissao);
  });

  it("duplicar copia ordem, tons e quem canta, sem escala; outra igreja não duplica", async () => {
    const origem = await criarCulto(app, ctxA, { data: "2027-01-10", ocasiao: "Santa Ceia" });
    const item = await adicionarItem(app, ctxA, origem.id, { musicaId: musicaA });
    await ajustarItem(app, ctxA, item.id, { tom: "E", cantor: "Lia" });

    const novo = await duplicarCulto(app, ctxA, origem.id, { data: "2027-02-07" });
    const copia = (await obterCulto(app, ctxA, novo.id))!;
    expect(copia.ocasiao).toBe("Santa Ceia");
    expect(copia.data).toBe("2027-02-07");
    expect(copia.itens).toHaveLength(1);
    expect(copia.itens[0]).toMatchObject({ musicaId: musicaA, tom: "E", cantor: "Lia", fonte: "setlist", tomExecutado: null });

    await expect(duplicarCulto(app, ctxB, origem.id, { data: "2027-02-07" })).rejects.toBeInstanceOf(NaoEncontrado);
    await expect(duplicarCulto(app, ctxCantorA, origem.id, { data: "2027-02-07" })).rejects.toBeInstanceOf(SemPermissao);
  });

  it("encerrar grava o tom tocado, congela o culto e alimenta o histórico de tons", async () => {
    const lia = await criarPessoa(app, ctxA, "Lia");
    const culto = await criarCulto(app, ctxA, { data: "2027-03-07" });
    const item = await adicionarItem(app, ctxA, culto.id, { musicaId: musicaA });
    await ajustarItem(app, ctxA, item.id, { tom: "E", pessoaId: lia.id });

    // Na hora a música subiu meio tom: o tocado foi F.
    await expect(encerrarCulto(app, ctxCantorA, culto.id)).rejects.toBeInstanceOf(SemPermissao);
    await expect(encerrarCulto(app, ctxB, culto.id)).rejects.toBeInstanceOf(NaoEncontrado);
    await encerrarCulto(app, ctxA, culto.id, { [item.id]: "F" });

    const encerrado = (await obterCulto(app, ctxA, culto.id))!;
    expect(encerrado.encerradoEm).not.toBeNull();
    expect(encerrado.encerradoPor).toBe("ana");
    expect(encerrado.itens[0]).toMatchObject({ tom: "E", tomExecutado: "F" });

    // Congelado: ninguém muda ordem, tom ou itens.
    await expect(ajustarItem(app, ctxA, item.id, { tom: "G" })).rejects.toBeInstanceOf(CultoEncerrado);
    await expect(adicionarItem(app, ctxA, culto.id, { musicaId: musicaA })).rejects.toBeInstanceOf(CultoEncerrado);
    await expect(removerItem(app, ctxA, item.id)).rejects.toBeInstanceOf(CultoEncerrado);
    await expect(moverItem(app, ctxA, item.id, "subir")).rejects.toBeInstanceOf(CultoEncerrado);
    await expect(encerrarCulto(app, ctxA, culto.id)).rejects.toBeInstanceOf(CultoEncerrado);

    // O histórico de Lia usa o tom TOCADO.
    const tons = await tonsDasPessoas(app, ctxA, [musicaA]);
    expect(tons.get(chaveTons(lia.id, musicaA))!.historico[0]).toMatchObject({ tom: "F", data: "2027-03-07" });

    // Palco do culto encerrado mostra o tom tocado.
    const palco = (await obterPalco(app, ctxA, culto.id))!;
    expect(palco.ordem[0].tomCombinado).toBe("F");

    // Sugestão: Lia tinha E como habitual (gravado ao escolher). Cantou F só uma vez → sem sugestão.
    const semEste = await tonsDasPessoas(app, ctxA, [musicaA], culto.id);
    const itens = encerrado.itens.map((i) => ({ pessoaId: i.pessoaId, musicaId: i.musicaId, titulo: i.tituloRegistrado, cantor: i.cantor, tomExecutado: i.tomExecutado }));
    expect(sugestoesDeHabitual(itens, semEste)).toEqual([]);
  });

  it("só o administrador reabre um culto encerrado por engano", async () => {
    const culto = await criarCulto(app, ctxA, { data: "2027-04-04" });
    await encerrarCulto(app, ctxA, culto.id);
    await expect(reabrirCulto(app, ctxA, culto.id)).rejects.toBeInstanceOf(SemPermissao);
    await expect(reabrirCulto(app, ctxB, culto.id)).rejects.toBeInstanceOf(NaoEncontrado);
    await reabrirCulto(app, ctxAdminA, culto.id);
    expect((await obterCulto(app, ctxA, culto.id))!.encerradoEm).toBeNull();
  });

  it("ajustar item registra quem e quando (RNF-08)", async () => {
    const culto = await criarCulto(app, ctxA, { data: "2027-05-02" });
    const item = await adicionarItem(app, ctxA, culto.id, { musicaId: musicaA });
    const ajustado = await ajustarItem(app, ctxCantorA, item.id, { tom: "C" });
    expect(ajustado.alteradoPor).toBe("carla");
    expect(ajustado.alteradoEm).not.toBeNull();
  });

  it("temas, mapa e notas de VS ficam na ficha e aparecem no palco", async () => {
    await editarMusica(app, ctxA, musicaA, {
      titulo: "Música da A",
      tomOriginal: "D",
      bpm: "72",
      temas: "Cruz, espírito santo, cruz",
      clima: "lenta",
      mapa: "Intro · V1 · Refrão",
      notasVs: "Click 4 tempos",
    });
    const [m] = await admin.select().from(musicas).where(eq(musicas.id, musicaA));
    expect(m.temas).toEqual(["cruz", "espírito santo"]);
    expect(m.clima).toBe("lenta");
    await expect(editarMusica(app, ctxA, musicaA, { titulo: "x", clima: "rapida" })).rejects.toThrow();

    const culto = await criarCulto(app, ctxA, { data: "2027-06-06" });
    await adicionarItem(app, ctxA, culto.id, { musicaId: musicaA });
    const palco = (await obterPalco(app, ctxA, culto.id))!;
    expect(palco.ordem[0].musica).toMatchObject({ bpm: 72, mapa: "Intro · V1 · Refrão", notasVs: "Click 4 tempos" });
  });
});
