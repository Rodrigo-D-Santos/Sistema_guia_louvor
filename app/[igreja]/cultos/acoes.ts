"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ZodError } from "zod";
import { adicionarDoCatalogo, adicionarItem, ajustarItem, apagarCulto, criarCulto, CultoEncerrado, definirArquivoCulto, definirResponsavel, duplicarCulto, encerrarCulto, moverItem, NaoEncontrado, reabrirCulto, removerItem } from "@/lib/db/cultos";
import { buscarNoCatalogo, obterFaixa } from "@/lib/catalogo/deezer";
import { criarPessoa, definirTomHabitual } from "@/lib/db/pessoas";
import { enriquecerFaixa } from "@/lib/catalogo/enriquecer";
import { mesmaMusica } from "@/lib/dominio/busca";
import { CURADORIA } from "@/lib/dominio/curadoria";
import { SemPermissao } from "@/lib/dominio/permissoes";
import { chaveYoutube, exigirContexto, obterDb } from "@/lib/servidor";

// O contexto é sempre recalculado no servidor: slug e ids vindos do formulário não dão acesso por si só.

export type EstadoFormulario = { erro?: string; valores?: Record<string, string> };

const texto = (dados: FormData, campo: string) => String(dados.get(campo) ?? "");

export async function arquivarCulto(igreja: string, cultoId: string, arquivar: boolean) {
  const ctx = await exigirContexto(igreja);
  await definirArquivoCulto(obterDb(), ctx, cultoId, arquivar);
  const base = `/${ctx.igrejaSlug}/cultos`;
  revalidatePath(base);
  revalidatePath(`${base}/${cultoId}`);
  revalidatePath(`/${ctx.igrejaSlug}/musicas`);
  redirect(arquivar ? base : `${base}/${cultoId}`);
}

export async function apagarCultoDeVez(igreja: string, cultoId: string): Promise<void> {
  const ctx = await exigirContexto(igreja);
  await apagarCulto(obterDb(), ctx, cultoId);
  revalidatePath(`/${ctx.igrejaSlug}/cultos`);
  revalidatePath(`/${ctx.igrejaSlug}/musicas`);
  redirect(`/${ctx.igrejaSlug}/cultos`);
}

function mensagem(e: unknown): string | null {
  if (e instanceof ZodError) return e.issues.map((i) => i.message).join(" ");
  if (e instanceof SemPermissao || e instanceof NaoEncontrado || e instanceof CultoEncerrado) return e.message;
  return null;
}

export async function novoCulto(igreja: string, _anterior: EstadoFormulario, dados: FormData): Promise<EstadoFormulario> {
  const ctx = await exigirContexto(igreja);
  const valores = {
    data: texto(dados, "data"),
    nome: texto(dados, "nome"),
    ocasiao: texto(dados, "ocasiao"),
    observacoes: texto(dados, "observacoes"),
  };
  let id: string;
  try {
    id = (await criarCulto(obterDb(), ctx, valores)).id;
  } catch (e) {
    const erro = mensagem(e);
    if (erro) return { erro, valores };
    throw e;
  }
  revalidatePath(`/${igreja}/cultos`);
  // Depois de criar, vai direto montar o repertório (busca aberta).
  redirect(`/${igreja}/cultos/${id}?editar=1`);
}

// O campo "quem" traz o id de uma pessoa cadastrada ou "texto:<nome>" (cantor antigo, sem cadastro).
function lerQuem(dados: FormData): { pessoaId: string; cantor: string } {
  const quem = texto(dados, "quem");
  if (quem.startsWith("texto:")) return { pessoaId: "", cantor: quem.slice(6) };
  return { pessoaId: quem, cantor: "" };
}

export async function salvarItem(igreja: string, cultoId: string, itemId: string, dados: FormData): Promise<void> {
  const ctx = await exigirContexto(igreja);
  await ajustarItem(obterDb(), ctx, itemId, {
    tom: texto(dados, "tom"),
    ...lerQuem(dados),
    observacao: texto(dados, "observacao"),
  });
  revalidatePath(`/${igreja}/cultos/${cultoId}`);
}

/** Salva o item e torna o tom escolhido o habitual da pessoa nesta música (ação explícita). */
export async function salvarComoHabitual(
  igreja: string,
  cultoId: string,
  itemId: string,
  musicaId: string,
  dados: FormData,
): Promise<void> {
  const ctx = await exigirContexto(igreja);
  const { pessoaId } = lerQuem(dados);
  const tom = texto(dados, "tom");
  if (pessoaId && tom) await definirTomHabitual(obterDb(), ctx, pessoaId, musicaId, tom);
  await salvarItem(igreja, cultoId, itemId, dados);
}

export async function cadastrarPessoa(igreja: string, cultoId: string, dados: FormData): Promise<void> {
  const ctx = await exigirContexto(igreja);
  const nome = texto(dados, "nome").trim();
  if (nome) await criarPessoa(obterDb(), ctx, nome);
  revalidatePath(`/${igreja}/cultos/${cultoId}`);
}

export async function tirarItem(igreja: string, cultoId: string, itemId: string): Promise<void> {
  const ctx = await exigirContexto(igreja);
  await removerItem(obterDb(), ctx, itemId);
  revalidatePath(`/${igreja}/cultos/${cultoId}`);
}

export async function mudarOrdem(igreja: string, cultoId: string, itemId: string, direcao: "subir" | "descer"): Promise<void> {
  const ctx = await exigirContexto(igreja);
  await moverItem(obterDb(), ctx, itemId, direcao);
  revalidatePath(`/${igreja}/cultos/${cultoId}`);
}

export type EstadoAdicao = { ok?: string; erro?: string };

/** Um toque na busca do culto: música que já está no repertório da igreja. */
export async function adicionarDoRepertorio(igreja: string, cultoId: string, musicaId: string): Promise<EstadoAdicao> {
  const ctx = await exigirContexto(igreja);
  try {
    await adicionarItem(obterDb(), ctx, cultoId, { musicaId });
  } catch (e) {
    const erro = mensagem(e);
    if (erro) return { erro };
    throw e;
  }
  revalidatePath(`/${igreja}/cultos/${cultoId}`);
  return { ok: "Adicionada" };
}

/**
 * Um toque na busca do culto: faixa do catálogo (Deezer). Os dados são buscados de novo
 * no servidor pelo id; nada do formulário além do id é aceito.
 */
export async function adicionarFaixaAoCulto(igreja: string, cultoId: string, faixaId: string): Promise<EstadoAdicao> {
  const ctx = await exigirContexto(igreja);
  let faixa;
  try {
    faixa = await obterFaixa(faixaId);
  } catch {
    return { erro: "O catálogo não respondeu. Tente de novo." };
  }
  if (!faixa) return { erro: "Faixa não encontrada no catálogo." };
  try {
    await adicionarDoCatalogo(obterDb(), ctx, cultoId, await enriquecerFaixa(faixa, chaveYoutube()));
  } catch (e) {
    const erro = mensagem(e);
    if (erro) return { erro };
    throw e;
  }
  revalidatePath(`/${igreja}/cultos/${cultoId}`);
  revalidatePath(`/${igreja}/musicas`);
  return { ok: "Adicionada" };
}

// ---------------------------------------------------------------- ciclo do culto

export async function mudarResponsavel(igreja: string, cultoId: string, dados: FormData): Promise<void> {
  const ctx = await exigirContexto(igreja);
  const pessoaId = texto(dados, "responsavel");
  await definirResponsavel(obterDb(), ctx, cultoId, pessoaId || null);
  revalidatePath(`/${igreja}/cultos/${cultoId}`);
}

export async function duplicar(igreja: string, cultoId: string, _anterior: EstadoFormulario, dados: FormData): Promise<EstadoFormulario> {
  const ctx = await exigirContexto(igreja);
  let id: string;
  try {
    id = (await duplicarCulto(obterDb(), ctx, cultoId, {
      data: texto(dados, "data"),
      nome: texto(dados, "nome") || null,
      ocasiao: texto(dados, "ocasiao") || null,
    })).id;
  } catch (e) {
    const erro = mensagem(e);
    if (erro) return { erro };
    throw e;
  }
  revalidatePath(`/${igreja}/cultos`);
  redirect(`/${igreja}/cultos/${id}?editar=1`);
}

/** Os campos "tocado:<itemId>" trazem o tom em que cada música foi tocada. */
export async function encerrar(igreja: string, cultoId: string, _anterior: EstadoFormulario, dados: FormData): Promise<EstadoFormulario> {
  const ctx = await exigirContexto(igreja);
  const tocados: Record<string, string> = {};
  for (const [campo, valor] of dados.entries()) {
    if (campo.startsWith("tocado:")) tocados[campo.slice(7)] = String(valor);
  }
  try {
    await encerrarCulto(obterDb(), ctx, cultoId, tocados);
  } catch (e) {
    const erro = mensagem(e);
    if (erro) return { erro };
    throw e;
  }
  revalidatePath(`/${igreja}/cultos/${cultoId}`);
  revalidatePath(`/${igreja}/cultos`);
  revalidatePath(`/${igreja}/musicas`);
  redirect(`/${igreja}/cultos/${cultoId}`);
}

export async function reabrir(igreja: string, cultoId: string): Promise<void> {
  const ctx = await exigirContexto(igreja);
  await reabrirCulto(obterDb(), ctx, cultoId);
  revalidatePath(`/${igreja}/cultos/${cultoId}`);
}

/** Depois de encerrar: aceitar a sugestão e tornar este o tom habitual (ação explícita). */
export async function aceitarHabitual(igreja: string, cultoId: string, pessoaId: string, musicaId: string, tom: string): Promise<void> {
  const ctx = await exigirContexto(igreja);
  await definirTomHabitual(obterDb(), ctx, pessoaId, musicaId, tom);
  revalidatePath(`/${igreja}/cultos/${cultoId}`);
}

// ---------------------------------------------------------------- sugestões

/**
 * Música sugerida que a igreja ainda não tem. Só aceita título e artista que estão no catálogo de
 * louvores; capa, áudio, letra e vídeo são buscados no servidor. Se a Deezer não responder ou não
 * tiver a faixa, a ficha entra só com título e artista, e a equipe completa depois.
 */
export async function adicionarNovaAoCulto(igreja: string, cultoId: string, titulo: string, artista: string): Promise<EstadoAdicao> {
  const ctx = await exigirContexto(igreja);
  const curada = CURADORIA.find((c) => c.titulo === titulo && c.artista === artista);
  if (!curada) return { erro: "Música fora do catálogo de sugestões." };
  const faixa = await buscarNoCatalogo(`${curada.titulo} ${curada.artista}`, 15)
    .then((l) => l.find((f) => mesmaMusica(curada, f)))
    .catch(() => undefined);
  try {
    await adicionarDoCatalogo(obterDb(), ctx, cultoId, faixa
      ? { ...(await enriquecerFaixa(faixa, chaveYoutube())), titulo: curada.titulo }
      : { titulo: curada.titulo, artista: curada.artista, bpm: null, linkAudio: null, capaUrl: null });
  } catch (e) {
    const erro = mensagem(e);
    if (erro) return { erro };
    throw e;
  }
  revalidatePath(`/${igreja}/cultos/${cultoId}`);
  revalidatePath(`/${igreja}/musicas`);
  return { ok: "Adicionada" };
}
