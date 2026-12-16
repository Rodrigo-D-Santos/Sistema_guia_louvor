// Painel e sugestões de repertório (RF-26, RF-51). Funções puras sobre o repertório e o uso.

import type { Situacao } from "./musica";

export type MusicaResumo = { id: string; titulo: string; artista: string | null; clima: string | null; situacao: Situacao };
export type Uso = { vezes: number; ultima: string };

export const PERIODOS = [
  { valor: "3", rotulo: "3 meses", meses: 3 },
  { valor: "6", rotulo: "6 meses", meses: 6 },
  { valor: "12", rotulo: "12 meses", meses: 12 },
  { valor: "tudo", rotulo: "Tudo", meses: null },
] as const;
export type Periodo = (typeof PERIODOS)[number]["valor"];

/** Data "AAAA-MM-DD" n meses antes (dia limitado ao fim do mês). */
export function mesesAntes(data: string, n: number): string {
  const [a, m, d] = data.split("-").map(Number);
  const alvo = new Date(Date.UTC(a, m - 1 - n, 1));
  const ultimo = new Date(Date.UTC(alvo.getUTCFullYear(), alvo.getUTCMonth() + 1, 0)).getUTCDate();
  alvo.setUTCDate(Math.min(d, ultimo));
  return alvo.toISOString().slice(0, 10);
}

export function inicioDoPeriodo(periodo: string | undefined, hoje: string): { valor: Periodo; desde: string } {
  const p = PERIODOS.find((x) => x.valor === periodo) ?? PERIODOS[1];
  return { valor: p.valor, desde: p.meses ? mesesAntes(hoje, p.meses) : "1900-01-01" };
}

const porTitulo = (a: MusicaResumo, b: MusicaResumo) => a.titulo.localeCompare(b.titulo, "pt-BR");

/** Mais tocadas no período, com a contagem. */
export function maisTocadas<T extends MusicaResumo>(musicas: T[], usoPeriodo: Map<string, number>, n = 10) {
  return musicas
    .filter((m) => (usoPeriodo.get(m.id) ?? 0) > 0)
    .map((m) => ({ musica: m, vezes: usoPeriodo.get(m.id)! }))
    .sort((a, b) => b.vezes - a.vezes || porTitulo(a.musica, b.musica))
    .slice(0, n);
}

/** Já foram bem tocadas (2+ vezes), mas não aparecem há meses: boas para voltar. */
export function esquecidas<T extends MusicaResumo>(musicas: T[], uso: Map<string, Uso>, hoje: string, meses = 3, n = 10) {
  const limite = mesesAntes(hoje, meses);
  return musicas
    .flatMap((m) => {
      const u = uso.get(m.id);
      return u && u.vezes >= 2 && u.ultima < limite ? [{ musica: m, ...u }] : [];
    })
    .sort((a, b) => b.vezes - a.vezes || a.ultima.localeCompare(b.ultima))
    .slice(0, n);
}

/** Tiradas (ou revisadas) e nunca tocadas: prontas para estrear. */
export function prontasParaEstrear<T extends MusicaResumo>(musicas: T[], uso: Map<string, Uso>, n = 10) {
  return musicas
    .filter((m) => (m.situacao === "tirada" || m.situacao === "revisada") && !uso.has(m.id))
    .sort(porTitulo)
    .slice(0, n);
}

/** Contagem por valor (situação, clima...), na ordem pedida. */
export function contarPor<T, K extends string>(itens: T[], chave: (t: T) => K, ordem: readonly K[]) {
  const mapa = new Map<K, number>(ordem.map((k) => [k, 0]));
  for (const i of itens) mapa.set(chave(i), (mapa.get(chave(i)) ?? 0) + 1);
  return ordem.map((k) => ({ chave: k, total: mapa.get(k) ?? 0 }));
}
