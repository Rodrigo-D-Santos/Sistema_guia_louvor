"use server";

import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { criarParte, editarLetra, editarMusica, MusicaNaoEncontrada, removerParte, salvarParte } from "@/lib/db/musicas";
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
