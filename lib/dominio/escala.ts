// Escala do louvor: funções de cada pessoa e quem serve em cada culto.
// Lista fixa de funções (questão Q-18): simples de escolher no celular e igual para todos.

import { z } from "zod";

export const FUNCOES = ["Ministro", "Vocal", "Violão", "Guitarra", "Teclado", "Baixo", "Bateria", "Percussão", "Som"] as const;
export type Funcao = (typeof FUNCOES)[number];

export const funcao = z.enum(FUNCOES, { message: "Função inválida." });

// Nome mostrado na tela. O valor gravado continua o mesmo ("Ministro" aparece como "Líder do time"),
// assim dá para trocar o nome sem mexer nos dados.
const ROTULOS: Partial<Record<Funcao, string>> = { Ministro: "Líder do time" };
export const rotuloFuncao = (f: string) => ROTULOS[f as Funcao] ?? f;

/** Lista de funções sem repetição, na ordem da escala. */
export const listaDeFuncoes = z
  .array(funcao)
  .max(FUNCOES.length)
  .transform((fs) => FUNCOES.filter((f) => fs.includes(f)));

export const STATUS_ESCALA = ["pendente", "confirmado", "recusado"] as const;
export type StatusEscala = (typeof STATUS_ESCALA)[number];

export const RESPOSTA: Record<StatusEscala, string> = {
  pendente: "a confirmar",
  confirmado: "confirmado",
  recusado: "não pode",
};

/** Quem canta (para o tom habitual) vem destas funções. */
export const FUNCOES_DE_VOZ: readonly Funcao[] = ["Ministro", "Vocal"];

const ordem = (f: string) => {
  const i = FUNCOES.indexOf(f as Funcao);
  return i < 0 ? FUNCOES.length : i;
};

/** Agrupa a escala por função, na ordem de FUNCOES; dentro da função, por nome. */
export function agruparPorFuncao<T extends { funcao: string; nome: string }>(itens: T[]): { funcao: string; itens: T[] }[] {
  const grupos = new Map<string, T[]>();
  for (const i of [...itens].sort((a, b) => ordem(a.funcao) - ordem(b.funcao) || a.nome.localeCompare(b.nome))) {
    grupos.set(i.funcao, [...(grupos.get(i.funcao) ?? []), i]);
  }
  return [...grupos].map(([funcao, itens]) => ({ funcao, itens }));
}

/**
 * Pessoas sugeridas para uma função: primeiro quem marcou essa função, depois as demais.
 * Dentro de cada grupo, quem está menos escalado no mês vem antes (reparte a escala).
 */
export function sugerirParaFuncao<T extends { id: string; nome: string; funcoes: string[] }>(
  pessoas: T[],
  f: string,
  vezesNoMes: Map<string, number>,
): { daFuncao: T[]; outras: T[] } {
  const porCarga = (a: T, b: T) => (vezesNoMes.get(a.id) ?? 0) - (vezesNoMes.get(b.id) ?? 0) || a.nome.localeCompare(b.nome);
  return {
    daFuncao: pessoas.filter((p) => p.funcoes.includes(f)).sort(porCarga),
    outras: pessoas.filter((p) => !p.funcoes.includes(f)).sort(porCarga),
  };
}

const NOMES_MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

/** Mês da visão geral ("2026-12"), com limites e vizinhos. Valor inválido cai no mês de hoje. */
export function mesDaEscala(pedido: string | undefined, hoje: string) {
  const valido = pedido && /^\d{4}-(0[1-9]|1[0-2])$/.test(pedido) ? pedido : hoje.slice(0, 7);
  const [ano, mes] = valido.split("-").map(Number);
  const desloca = (d: number) => {
    const t = new Date(Date.UTC(ano, mes - 1 + d, 1));
    return t.toISOString().slice(0, 7);
  };
  const ultimoDia = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
  return {
    mes: valido,
    desde: `${valido}-01`,
    ate: `${valido}-${String(ultimoDia).padStart(2, "0")}`,
    anterior: desloca(-1),
    proximo: desloca(1),
    rotulo: `${NOMES_MESES[mes - 1]} de ${ano}`,
  };
}

/** Quem serve no período: cada pessoa com os dias e funções, mais escalados primeiro. */
export function quemServe<T extends { pessoaId: string; nome: string; funcao: string; status: StatusEscala }>(
  cultos: { data: string; escala: T[] }[],
): { pessoaId: string; nome: string; vezes: { data: string; funcao: string; status: StatusEscala }[] }[] {
  const porPessoa = new Map<string, { pessoaId: string; nome: string; vezes: { data: string; funcao: string; status: StatusEscala }[] }>();
  for (const c of cultos) {
    for (const i of c.escala) {
      const p = porPessoa.get(i.pessoaId) ?? { pessoaId: i.pessoaId, nome: i.nome, vezes: [] };
      p.vezes.push({ data: c.data, funcao: i.funcao, status: i.status });
      porPessoa.set(i.pessoaId, p);
    }
  }
  return [...porPessoa.values()].sort((a, b) => b.vezes.length - a.vezes.length || a.nome.localeCompare(b.nome));
}

const dataIso = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida.");

/** Período em que a pessoa não pode (um dia: início = fim). No máximo um ano de uma vez. */
export const periodoIndisponivel = z
  .object({ inicio: dataIso, fim: dataIso, motivo: z.string().trim().max(120).nullable() })
  .refine((p) => p.fim >= p.inicio, "A data final vem antes da inicial.")
  .refine((p) => Date.parse(p.fim) - Date.parse(p.inicio) <= 366 * 24 * 60 * 60 * 1000, "Período maior que um ano.")
  .transform((p) => ({ ...p, motivo: p.motivo || null }));

/** Pessoas que não podem numa data (para separar na hora de escalar). */
export function indisponiveisEm(lista: { pessoaId: string; inicio: string; fim: string }[], data: string): Set<string> {
  return new Set(lista.filter((a) => a.inicio <= data && data <= a.fim).map((a) => a.pessoaId));
}
