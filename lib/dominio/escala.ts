// Escala do louvor: funções de cada pessoa e quem serve em cada culto.
// Lista fixa de funções (questão Q-18): simples de escolher no celular e igual para todos.

import { z } from "zod";

export const FUNCOES = ["Ministro", "Vocal", "Violão", "Guitarra", "Teclado", "Baixo", "Bateria", "Percussão", "Som"] as const;
export type Funcao = (typeof FUNCOES)[number];

export const funcao = z.enum(FUNCOES, { message: "Função inválida." });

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
