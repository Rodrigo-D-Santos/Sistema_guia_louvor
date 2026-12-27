// Repositório de músicas. Toda função exige ContextoIgreja e filtra por igreja_id.

import { and, asc, eq, isNull, sql } from "drizzle-orm";
import type { Db } from "./conexao";
import { naIgreja, type ContextoIgreja, type Tx } from "./contexto";
import { musicaPartes, musicas, type Musica, type MusicaParte } from "./schema";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Uma música da igreja com as partes em ordem; null se não existir nesta igreja. */
export async function obterMusica(
  db: Db,
  ctx: ContextoIgreja,
  id: string,
): Promise<(Musica & { partes: MusicaParte[] }) | null> {
  if (!UUID.test(id)) return null;
  return naIgreja(db, ctx, async (tx) => {
    const [musica] = await tx
      .select()
      .from(musicas)
      .where(and(eq(musicas.igrejaId, ctx.igrejaId), eq(musicas.id, id)));
    if (!musica) return null;
    const partes = await tx
      .select()
      .from(musicaPartes)
      .where(and(eq(musicaPartes.igrejaId, ctx.igrejaId), eq(musicaPartes.musicaId, id)))
      .orderBy(asc(musicaPartes.ordem));
    return { ...musica, partes };
  });
}
import { exigirPermissao, pode } from "../dominio/permissoes";
import {
  esquemaEdicaoMusica,
  esquemaLetra,
  esquemaParte,
  situacaoValida,
  validarNovaMusica,
  type EdicaoMusica,
  type NovaMusica,
  type ParteEntrada,
} from "../dominio/musica";

export async function listarMusicas(db: Db, ctx: ContextoIgreja): Promise<Musica[]> {
  return naIgreja(db, ctx, (tx) =>
    tx.select().from(musicas).where(eq(musicas.igrejaId, ctx.igrejaId)).orderBy(asc(musicas.titulo)),
  );
}

export async function criarMusica(db: Db, ctx: ContextoIgreja, entrada: NovaMusica): Promise<Musica> {
  exigirPermissao(ctx.papel, "editar_repertorio");
  const dados = validarNovaMusica(entrada);
  const [criada] = await naIgreja(db, ctx, (tx) =>
    tx
      .insert(musicas)
      .values({ ...dados, igrejaId: ctx.igrejaId, criadoPor: ctx.usuarioId })
      .returning(),
  );
  return criada;
}

// ---------------------------------------------------------------- edição

export class MusicaNaoEncontrada extends Error {
  constructor() {
    super("Música não encontrada nesta igreja.");
    this.name = "MusicaNaoEncontrada";
  }
}

async function exigirMusica(tx: Tx, ctx: ContextoIgreja, id: string) {
  if (!UUID.test(id)) throw new MusicaNaoEncontrada();
  const [m] = await tx
    .select({ id: musicas.id })
    .from(musicas)
    .where(and(eq(musicas.igrejaId, ctx.igrejaId), eq(musicas.id, id)))
    .for("update");
  if (!m) throw new MusicaNaoEncontrada();
}

/** Dados da música (título, tom, BPM, cifra, links...). Papel com "editar_repertorio". */
export async function editarMusica(db: Db, ctx: ContextoIgreja, id: string, entrada: EdicaoMusica): Promise<void> {
  exigirPermissao(ctx.papel, "editar_repertorio");
  const dados = esquemaEdicaoMusica.parse(entrada);
  await naIgreja(db, ctx, async (tx) => {
    await exigirMusica(tx, ctx, id);
    await tx.update(musicas).set(dados).where(and(eq(musicas.igrejaId, ctx.igrejaId), eq(musicas.id, id)));
  });
}

/** Letra completa. Quem edita letras (cantor) ou o repertório (músico, líder). */
export async function editarLetra(db: Db, ctx: ContextoIgreja, id: string, letra: string): Promise<void> {
  if (!pode(ctx.papel, "editar_letras")) exigirPermissao(ctx.papel, "editar_repertorio");
  const dados = esquemaLetra.parse({ letra });
  await naIgreja(db, ctx, async (tx) => {
    await exigirMusica(tx, ctx, id);
    // Salva pela equipe = revisada: a marca de letra automática sai.
    await tx.update(musicas).set({ ...dados, letraFonte: null }).where(and(eq(musicas.igrejaId, ctx.igrejaId), eq(musicas.id, id)));
  });
}

/**
 * Letra puxada automaticamente (ex.: LRCLIB). Só preenche se a ficha ainda não tem letra,
 * para nunca sobrescrever o que a equipe digitou. Devolve true se gravou.
 */
export async function preencherLetraAutomatica(
  db: Db,
  ctx: ContextoIgreja,
  id: string,
  letra: string,
  fonte: string,
): Promise<boolean> {
  if (!pode(ctx.papel, "editar_letras")) exigirPermissao(ctx.papel, "editar_repertorio");
  const dados = esquemaLetra.parse({ letra });
  return naIgreja(db, ctx, async (tx) => {
    await exigirMusica(tx, ctx, id);
    const feitas = await tx
      .update(musicas)
      .set({ letra: dados.letra, letraFonte: fonte })
      .where(and(eq(musicas.igrejaId, ctx.igrejaId), eq(musicas.id, id), isNull(musicas.letra)))
      .returning({ id: musicas.id });
    return feitas.length > 0;
  });
}

/** Músicas da igreja ainda sem vídeo, em ordem de título (para completar o player). */
export async function musicasSemVideo(
  db: Db,
  ctx: ContextoIgreja,
  limite: number,
  pular = 0,
): Promise<{ total: number; lote: { id: string; titulo: string; artista: string | null }[] }> {
  exigirPermissao(ctx.papel, "editar_repertorio");
  return naIgreja(db, ctx, async (tx) => {
    const filtro = and(eq(musicas.igrejaId, ctx.igrejaId), isNull(musicas.linkVideo));
    const [{ total }] = await tx.select({ total: sql<number>`count(*)::int` }).from(musicas).where(filtro);
    const lote = await tx
      .select({ id: musicas.id, titulo: musicas.titulo, artista: musicas.artista })
      .from(musicas)
      .where(filtro)
      .orderBy(asc(musicas.titulo), asc(musicas.id))
      .limit(Math.max(0, Math.min(limite, 100)))
      .offset(Math.max(0, Math.trunc(pular)));
    return { total: Number(total), lote };
  });
}

/**
 * Vídeo achado automaticamente. Só grava se a ficha ainda não tem vídeo, para nunca
 * sobrescrever o que a equipe colou. Devolve true se gravou.
 */
export async function preencherVideoAutomatico(db: Db, ctx: ContextoIgreja, id: string, link: string): Promise<boolean> {
  exigirPermissao(ctx.papel, "editar_repertorio");
  if (!/^https:\/\/www\.youtube\.com\/watch\?v=[A-Za-z0-9_-]{11}$/.test(link)) throw new Error("Link de vídeo inválido.");
  return naIgreja(db, ctx, async (tx) => {
    await exigirMusica(tx, ctx, id);
    const feitas = await tx
      .update(musicas)
      .set({ linkVideo: link })
      .where(and(eq(musicas.igrejaId, ctx.igrejaId), eq(musicas.id, id), isNull(musicas.linkVideo)))
      .returning({ id: musicas.id });
    return feitas.length > 0;
  });
}

export async function criarParte(db: Db, ctx: ContextoIgreja, musicaId: string, entrada: ParteEntrada): Promise<MusicaParte> {
  exigirPermissao(ctx.papel, "editar_repertorio");
  const dados = esquemaParte.parse(entrada);
  return naIgreja(db, ctx, async (tx) => {
    await exigirMusica(tx, ctx, musicaId);
    const [{ ultima }] = await tx
      .select({ ultima: sql<number>`coalesce(max(${musicaPartes.ordem}), 0)::int` })
      .from(musicaPartes)
      .where(and(eq(musicaPartes.igrejaId, ctx.igrejaId), eq(musicaPartes.musicaId, musicaId)));
    const [parte] = await tx
      .insert(musicaPartes)
      .values({ igrejaId: ctx.igrejaId, musicaId, ordem: Number(ultima) + 1, ...dados })
      .returning();
    return parte;
  });
}

async function exigirParte(tx: Tx, ctx: ContextoIgreja, parteId: string) {
  if (!UUID.test(parteId)) throw new MusicaNaoEncontrada();
  const [p] = await tx
    .select()
    .from(musicaPartes)
    .where(and(eq(musicaPartes.igrejaId, ctx.igrejaId), eq(musicaPartes.id, parteId)));
  if (!p) throw new MusicaNaoEncontrada();
  return p;
}

export async function salvarParte(db: Db, ctx: ContextoIgreja, parteId: string, entrada: ParteEntrada): Promise<void> {
  exigirPermissao(ctx.papel, "editar_repertorio");
  const dados = esquemaParte.parse(entrada);
  await naIgreja(db, ctx, async (tx) => {
    await exigirParte(tx, ctx, parteId);
    await tx.update(musicaPartes).set(dados).where(and(eq(musicaPartes.igrejaId, ctx.igrejaId), eq(musicaPartes.id, parteId)));
  });
}

export async function removerParte(db: Db, ctx: ContextoIgreja, parteId: string): Promise<void> {
  exigirPermissao(ctx.papel, "editar_repertorio");
  await naIgreja(db, ctx, async (tx) => {
    await exigirParte(tx, ctx, parteId);
    await tx.delete(musicaPartes).where(and(eq(musicaPartes.igrejaId, ctx.igrejaId), eq(musicaPartes.id, parteId)));
  });
}

export type DadosCatalogo = {
  titulo: string;
  artista: string;
  bpm: number | null;
  /** Nulo quando a música veio só do catálogo de louvores e a Deezer não a encontrou. */
  linkAudio: string | null;
  capaUrl: string | null;
  /** Letra puxada automaticamente e sua fonte (ex.: "LRCLIB"). */
  letra?: { texto: string; fonte: string } | null;
  linkVideo?: string | null;
};

/** Cria uma música a partir do catálogo externo (só metadados e links). Papel com "editar_repertorio". */
export async function criarMusicaDoCatalogo(db: Db, ctx: ContextoIgreja, dados: DadosCatalogo): Promise<Musica> {
  exigirPermissao(ctx.papel, "editar_repertorio");
  const base = validarNovaMusica({ titulo: dados.titulo, artista: dados.artista, bpm: dados.bpm ?? "" });
  const [criada] = await naIgreja(db, ctx, (tx) =>
    tx
      .insert(musicas)
      .values({
        ...base,
        linkAudio: dados.linkAudio,
        capaUrl: dados.capaUrl,
        linkVideo: dados.linkVideo ?? null,
        letra: dados.letra?.texto ?? null,
        letraFonte: dados.letra ? dados.letra.fonte : null,
        igrejaId: ctx.igrejaId,
        criadoPor: ctx.usuarioId,
      })
      .returning(),
  );
  return criada;
}

/** Marca a situação do arranjo (não tirada, em andamento, tirada, revisada), com quem e quando. */
export async function definirSituacao(db: Db, ctx: ContextoIgreja, id: string, situacao: string): Promise<void> {
  exigirPermissao(ctx.papel, "editar_repertorio");
  const valida = situacaoValida.parse(situacao);
  await naIgreja(db, ctx, async (tx) => {
    await exigirMusica(tx, ctx, id);
    await tx.update(musicas).set({ situacao: valida, situacaoEm: new Date(), situacaoPor: ctx.usuarioId })
      .where(and(eq(musicas.igrejaId, ctx.igrejaId), eq(musicas.id, id)));
  });
}
