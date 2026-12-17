"use server";

import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { redirect } from "next/navigation";
import { FONTE_LRCLIB } from "@/lib/catalogo/enriquecer";
import { buscarLetra } from "@/lib/catalogo/lrclib";
import { criarParte, definirSituacao, editarLetra, editarMusica, MusicaNaoEncontrada, obterMusica, preencherLetraAutomatica, removerParte, salvarParte } from "@/lib/db/musicas";
import { SemPermissao } from "@/lib/dominio/permissoes";
import { exigirContexto, obterDb } from "@/lib/servidor";

// O contexto é sempre recalculado no servidor: ids vindos do formulário não dão acesso por si só.

export type Estado = { erro?: string; ok?: string };

const texto = (d: FormData, c: string) => String(d.get(c) ?? "");

function falha(e: unknown): Estado {
  if (e instanceof ZodError) return { erro: e.issues.map((i) => i.message).join(" ") };
  if (e instanceof SemPermissao || e instanceof MusicaNaoEncontrada) return { erro: e.message };
  throw e;
}

function atualizar(igreja: string, id: string) {
  revalidatePath(`/${igreja}/musicas/${id}`);
  revalidatePath(`/${igreja}/musicas`);
}

export async function salvarDados(igreja: string, id: string, _a: Estado, d: FormData): Promise<Estado> {
  const ctx = await exigirContexto(igreja);
  try {
    await editarMusica(obterDb(), ctx, id, {
      titulo: texto(d, "titulo"),
      artista: texto(d, "artista"),
      tomOriginal: texto(d, "tomOriginal"),
      bpm: texto(d, "bpm"),
      compasso: texto(d, "compasso"),
      observacoes: texto(d, "observacoes"),
      cifra: texto(d, "cifra"),
      tomCifra: texto(d, "tomCifra"),
      linkVideo: texto(d, "linkVideo"),
      linkAudio: texto(d, "linkAudio"),
      linkCifra: texto(d, "linkCifra"),
      linkSpotify: texto(d, "linkSpotify"),
      linkLetra: texto(d, "linkLetra"),
      clima: texto(d, "clima"),
      temas: texto(d, "temas"),
      mapa: texto(d, "mapa"),
      notasVs: texto(d, "notasVs"),
    });
  } catch (e) {
    return falha(e);
  }
  atualizar(igreja, id);
  return { ok: "Salvo." };
}

export async function salvarLetra(igreja: string, id: string, _a: Estado, d: FormData): Promise<Estado> {
  const ctx = await exigirContexto(igreja);
  try {
    await editarLetra(obterDb(), ctx, id, texto(d, "letra"));
  } catch (e) {
    return falha(e);
  }
  atualizar(igreja, id);
  return { ok: "Letra salva." };
}

export async function novaParte(igreja: string, id: string, _a: Estado, d: FormData): Promise<Estado> {
  const ctx = await exigirContexto(igreja);
  try {
    await criarParte(obterDb(), ctx, id, { titulo: texto(d, "titulo"), conteudo: texto(d, "conteudo") });
  } catch (e) {
    return falha(e);
  }
  atualizar(igreja, id);
  return { ok: "Parte adicionada." };
}

export async function gravarParte(igreja: string, id: string, parteId: string, _a: Estado, d: FormData): Promise<Estado> {
  const ctx = await exigirContexto(igreja);
  try {
    await salvarParte(obterDb(), ctx, parteId, { titulo: texto(d, "titulo"), conteudo: texto(d, "conteudo") });
  } catch (e) {
    return falha(e);
  }
  atualizar(igreja, id);
  return { ok: "Salvo." };
}

export async function apagarParte(igreja: string, id: string, parteId: string): Promise<void> {
  const ctx = await exigirContexto(igreja);
  await removerParte(obterDb(), ctx, parteId);
  atualizar(igreja, id);
}

/** Botão "Buscar letra automaticamente": só preenche ficha sem letra (nunca sobrescreve). */
export async function puxarLetra(igreja: string, id: string): Promise<void> {
  const ctx = await exigirContexto(igreja);
  const musica = await obterMusica(obterDb(), ctx, id);
  if (!musica) throw new MusicaNaoEncontrada();
  let achou = false;
  if (!musica.letra) {
    const letra = await buscarLetra({ titulo: musica.titulo, artista: musica.artista });
    if (letra) achou = await preencherLetraAutomatica(obterDb(), ctx, id, letra.letra, FONTE_LRCLIB);
  }
  atualizar(igreja, id);
  redirect(`/${igreja}/musicas/${id}?aba=letra${achou || musica.letra ? "" : "&letra=nao-achou"}`);
}

export async function mudarSituacao(igreja: string, id: string, situacao: string): Promise<void> {
  const ctx = await exigirContexto(igreja);
  await definirSituacao(obterDb(), ctx, id, situacao);
  atualizar(ctx.igrejaSlug, id);
}
