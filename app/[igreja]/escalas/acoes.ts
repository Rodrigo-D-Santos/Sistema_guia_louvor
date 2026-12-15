"use server";

import { revalidatePath } from "next/cache";
import { definirFuncoes, escalar, responderEscala, tirarDaEscala } from "@/lib/db/escalas";
import { criarPessoa } from "@/lib/db/pessoas";
import { STATUS_ESCALA, type StatusEscala } from "@/lib/dominio/escala";
import { exigirContexto, obterDb } from "@/lib/servidor";

// O contexto é sempre recalculado no servidor; permissões ficam em lib/db/escalas.ts.

function revalidar(igreja: string, cultoId?: string) {
  revalidatePath(`/${igreja}/escalas`);
  if (cultoId) revalidatePath(`/${igreja}/cultos/${cultoId}`);
}

const funcoesDoFormulario = (dados: FormData) => dados.getAll("funcao").map(String);

export async function salvarFuncoes(igreja: string, pessoaId: string, dados: FormData): Promise<void> {
  const ctx = await exigirContexto(igreja);
  await definirFuncoes(obterDb(), ctx, pessoaId, funcoesDoFormulario(dados));
  revalidar(ctx.igrejaSlug);
}

export async function cadastrarNaEquipe(igreja: string, dados: FormData): Promise<void> {
  const ctx = await exigirContexto(igreja);
  const nome = String(dados.get("nome") ?? "").trim();
  if (!nome) return;
  const pessoa = await criarPessoa(obterDb(), ctx, nome);
  await definirFuncoes(obterDb(), ctx, pessoa.id, funcoesDoFormulario(dados));
  revalidar(ctx.igrejaSlug);
}

export async function adicionarNaEscala(igreja: string, cultoId: string, funcao: string, dados: FormData): Promise<void> {
  const ctx = await exigirContexto(igreja);
  const pessoaId = String(dados.get("pessoa") ?? "");
  if (pessoaId) await escalar(obterDb(), ctx, cultoId, pessoaId, funcao);
  revalidar(ctx.igrejaSlug, cultoId);
}

export async function removerDaEscala(igreja: string, cultoId: string, escalaId: string): Promise<void> {
  const ctx = await exigirContexto(igreja);
  await tirarDaEscala(obterDb(), ctx, escalaId);
  revalidar(ctx.igrejaSlug, cultoId);
}

export async function responder(igreja: string, cultoId: string, escalaId: string, status: StatusEscala): Promise<void> {
  const ctx = await exigirContexto(igreja);
  if (!STATUS_ESCALA.includes(status)) return;
  await responderEscala(obterDb(), ctx, escalaId, status);
  revalidar(ctx.igrejaSlug, cultoId);
}
