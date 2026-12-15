"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { definirFuncoes, escalar, responderEscala, tirarDaEscala, tirarFuncaoDaEscala } from "@/lib/db/escalas";
import { criarPessoa } from "@/lib/db/pessoas";
import { STATUS_ESCALA, type StatusEscala } from "@/lib/dominio/escala";
import { exigirContexto, obterDb } from "@/lib/servidor";

// O contexto é sempre recalculado no servidor; permissões ficam em lib/db/escalas.ts.

function revalidar(igreja: string, cultoId?: string) {
  revalidatePath(`/${igreja}/escalas`);
  if (cultoId) revalidatePath(`/${igreja}/cultos/${cultoId}`);
}

const funcoesDoFormulario = (dados: FormData) => dados.getAll("funcao").map(String);

/** Salva e volta para a aba Escalas com o aviso de salvo (o bloco aparece recolhido). */
export async function salvarFuncoes(igreja: string, pessoaId: string, nome: string, dados: FormData): Promise<void> {
  const ctx = await exigirContexto(igreja);
  await definirFuncoes(obterDb(), ctx, pessoaId, funcoesDoFormulario(dados));
  revalidar(ctx.igrejaSlug);
  redirect(`/${ctx.igrejaSlug}/escalas?salvo=${encodeURIComponent(nome)}`);
}

export async function cadastrarNaEquipe(igreja: string, dados: FormData): Promise<void> {
  const ctx = await exigirContexto(igreja);
  const nome = String(dados.get("nome") ?? "").trim();
  if (!nome) return;
  const pessoa = await criarPessoa(obterDb(), ctx, nome);
  await definirFuncoes(obterDb(), ctx, pessoa.id, funcoesDoFormulario(dados));
  revalidar(ctx.igrejaSlug);
  redirect(`/${ctx.igrejaSlug}/escalas?salvo=${encodeURIComponent(pessoa.nome)}`);
}

/** Escala uma pessoa numa função (os dois vêm do formulário e são validados no servidor). */
export async function adicionarNaEscala(igreja: string, cultoId: string, dados: FormData): Promise<void> {
  const ctx = await exigirContexto(igreja);
  const pessoaId = String(dados.get("pessoa") ?? "");
  const funcao = String(dados.get("funcao") ?? "");
  if (pessoaId && funcao) await escalar(obterDb(), ctx, cultoId, pessoaId, funcao);
  revalidar(ctx.igrejaSlug, cultoId);
}

export async function removerDaEscala(igreja: string, cultoId: string, escalaId: string): Promise<void> {
  const ctx = await exigirContexto(igreja);
  await tirarDaEscala(obterDb(), ctx, escalaId);
  revalidar(ctx.igrejaSlug, cultoId);
}

export async function removerFuncao(igreja: string, cultoId: string, funcao: string): Promise<void> {
  const ctx = await exigirContexto(igreja);
  await tirarFuncaoDaEscala(obterDb(), ctx, cultoId, funcao);
  revalidar(ctx.igrejaSlug, cultoId);
}

export async function responder(igreja: string, cultoId: string, escalaId: string, status: StatusEscala): Promise<void> {
  const ctx = await exigirContexto(igreja);
  if (!STATUS_ESCALA.includes(status)) return;
  await responderEscala(obterDb(), ctx, escalaId, status);
  revalidar(ctx.igrejaSlug, cultoId);
}
