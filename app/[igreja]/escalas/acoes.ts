"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  definirFuncoes,
  escalar,
  marcarIndisponivel,
  removerIndisponibilidade,
  responderEscala,
  tirarDaEscala,
  tirarFuncaoDaEscala,
} from "@/lib/db/escalas";
import { criarCultosDoMes } from "@/lib/db/cultos";
import { cancelarConvite, criarConvite } from "@/lib/db/convites";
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

export type EstadoConvite = { codigo?: string; erro?: string };

/** Gera o link de convite (o código só volta aqui, para o administrador copiar). */
export async function gerarConvite(igreja: string, _anterior: EstadoConvite, dados: FormData): Promise<EstadoConvite> {
  const ctx = await exigirContexto(igreja);
  try {
    const codigo = await criarConvite(obterDb(), ctx, {
      papel: String(dados.get("papel") ?? ""),
      pessoaId: String(dados.get("pessoa") ?? "") || null,
    });
    revalidar(ctx.igrejaSlug);
    return { codigo };
  } catch (e) {
    return { erro: e instanceof Error && !e.message.includes("[") ? e.message : "Não foi possível gerar o convite." };
  }
}

export async function desfazerConvite(igreja: string, id: string): Promise<void> {
  const ctx = await exigirContexto(igreja);
  await cancelarConvite(obterDb(), ctx, id);
  revalidar(ctx.igrejaSlug);
}

export type EstadoAusencia = { ok?: boolean; erro?: string };

/** "Não posso nestes dias": um dia (só a data inicial) ou um período. */
export async function marcarAusencia(igreja: string, pessoaId: string, _anterior: EstadoAusencia, dados: FormData): Promise<EstadoAusencia> {
  const ctx = await exigirContexto(igreja);
  try {
    await marcarIndisponivel(obterDb(), ctx, pessoaId, {
      inicio: String(dados.get("inicio") ?? ""),
      fim: String(dados.get("fim") ?? ""),
      motivo: String(dados.get("motivo") ?? ""),
    });
  } catch (e) {
    const zod = e as { issues?: { message: string }[] };
    return { erro: zod.issues?.[0]?.message ?? "Não foi possível salvar." };
  }
  revalidar(ctx.igrejaSlug);
  return { ok: true };
}

export async function apagarAusencia(igreja: string, id: string): Promise<void> {
  const ctx = await exigirContexto(igreja);
  await removerIndisponibilidade(obterDb(), ctx, id);
  revalidar(ctx.igrejaSlug);
}

/** Abre os domingos marcados no formulário, com a ocasião de cada um. */
export async function abrirDomingos(igreja: string, dados: FormData): Promise<void> {
  const ctx = await exigirContexto(igreja);
  const datas = dados.getAll("data").map(String);
  await criarCultosDoMes(obterDb(), ctx, datas.map((data) => ({ data, ocasiao: String(dados.get(`ocasiao:${data}`) ?? "") })));
  revalidar(ctx.igrejaSlug);
  revalidatePath(`/${ctx.igrejaSlug}/cultos`);
}
