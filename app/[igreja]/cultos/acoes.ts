"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ZodError } from "zod";
import { adicionarItem, ajustarItem, criarCulto, definirArquivoCulto, moverItem, NaoEncontrado, removerItem } from "@/lib/db/cultos";
import { SemPermissao } from "@/lib/dominio/permissoes";
import { exigirContexto, obterDb } from "@/lib/servidor";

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

function mensagem(e: unknown): string | null {
  if (e instanceof ZodError) return e.issues.map((i) => i.message).join(" ");
  if (e instanceof SemPermissao || e instanceof NaoEncontrado) return e.message;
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
  redirect(`/${igreja}/cultos/${id}`);
}

export async function novoItem(igreja: string, cultoId: string, _anterior: EstadoFormulario, dados: FormData): Promise<EstadoFormulario> {
  const ctx = await exigirContexto(igreja);
  const valores = { musicaId: texto(dados, "musicaId"), tom: texto(dados, "tom"), cantor: texto(dados, "cantor") };
  try {
    await adicionarItem(obterDb(), ctx, cultoId, valores);
  } catch (e) {
    const erro = mensagem(e);
    if (erro) return { erro, valores };
    throw e;
  }
  revalidatePath(`/${igreja}/cultos/${cultoId}`);
  return {};
}

export async function salvarItem(igreja: string, cultoId: string, itemId: string, dados: FormData): Promise<void> {
  const ctx = await exigirContexto(igreja);
  await ajustarItem(obterDb(), ctx, itemId, {
    tom: texto(dados, "tom"),
    cantor: texto(dados, "cantor"),
    observacao: texto(dados, "observacao"),
  });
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
