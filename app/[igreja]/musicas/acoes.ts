"use server";

import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { criarMusica } from "@/lib/db/musicas";
import { SemPermissao } from "@/lib/dominio/permissoes";
import { exigirContexto, obterDb } from "@/lib/servidor";

// Em caso de erro, devolvemos o que foi digitado: o React limpa o formulário após cada envio.
export type EstadoFormulario = { erro?: string; ok?: boolean; valores?: Record<string, string> };

export async function adicionarMusica(
  igreja: string,
  _anterior: EstadoFormulario,
  dados: FormData,
): Promise<EstadoFormulario> {
  // O contexto é recalculado no servidor: o slug vindo do formulário não dá acesso por si só.
  const ctx = await exigirContexto(igreja);
  const valores = {
    titulo: String(dados.get("titulo") ?? ""),
    artista: String(dados.get("artista") ?? ""),
    tomOriginal: String(dados.get("tomOriginal") ?? ""),
    bpm: String(dados.get("bpm") ?? ""),
  };
  try {
    await criarMusica(obterDb(), ctx, valores);
  } catch (e) {
    if (e instanceof ZodError) return { erro: e.issues.map((i) => i.message).join(" "), valores };
    if (e instanceof SemPermissao) return { erro: e.message, valores };
    throw e;
  }
  revalidatePath(`/${igreja}/musicas`);
  return { ok: true };
}
