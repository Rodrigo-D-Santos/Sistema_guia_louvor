// Histórico de tons de uma pessoa numa música (SPEC-0002). Funções puras: o banco entrega as
// vezes em que ela cantou e o tom habitual; aqui se decide a sugestão e o resumo.

export type VezCantada = { tom: string; data: string; culto: string };

export type TonsDaPessoa = {
  /** Tom habitual, definido por ação explícita. Cantar uma vez em outro tom não o altera. */
  habitual: string | null;
  /** O habitual que vigorava antes da última mudança explícita. */
  anterior: string | null;
  /** Vezes em que cantou, da mais recente para a mais antiga. */
  historico: VezCantada[];
  /** Quantas vezes cantou em cada tom, do mais frequente para o menos. */
  frequencia: { tom: string; vezes: number }[];
};

export function resumirTons(habitual: string | null, anterior: string | null, vezes: VezCantada[]): TonsDaPessoa {
  const historico = [...vezes].sort((a, b) => (a.data < b.data ? 1 : a.data > b.data ? -1 : 0));
  const contagem = new Map<string, number>();
  for (const vez of historico) contagem.set(vez.tom, (contagem.get(vez.tom) ?? 0) + 1);
  const frequencia = [...contagem].map(([tom, n]) => ({ tom, vezes: n })).sort((a, b) => b.vezes - a.vezes);
  return { habitual, anterior, historico, frequencia };
}

/** Tom a sugerir quando a pessoa é escolhida: o habitual; sem ele, o da última vez que cantou. */
export function sugerirTom(tons: TonsDaPessoa | undefined): string | null {
  if (!tons) return null;
  return tons.habitual ?? tons.historico[0]?.tom ?? null;
}

export const chaveTons = (pessoaId: string, musicaId: string) => `${pessoaId}:${musicaId}`;
