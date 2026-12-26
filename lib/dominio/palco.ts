// Posição do modo palco guardada no aparelho: se a página recarregar (por exemplo quando a
// internet cai no meio do culto), o palco volta para a música em que estava, e não para a primeira.

export const chavePosicaoPalco = (cultoId: string) => `louvor:palco:posicao:${cultoId}`;

export function textoPosicao(itemId: string, indice: number): string {
  return JSON.stringify({ id: itemId, indice });
}

/** Índice a mostrar, a partir do que foi guardado. Prefere a mesma música; senão, a mesma posição. */
export function lerPosicao(ids: string[], guardado: string | null): number {
  if (!guardado || ids.length === 0) return 0;
  let valor: unknown;
  try {
    valor = JSON.parse(guardado);
  } catch {
    return 0;
  }
  if (!valor || typeof valor !== "object") return 0;
  const { id, indice } = valor as { id?: unknown; indice?: unknown };
  if (typeof id === "string") {
    const achado = ids.indexOf(id);
    if (achado >= 0) return achado;
  }
  if (typeof indice === "number" && Number.isInteger(indice) && indice >= 0) return Math.min(indice, ids.length - 1);
  return 0;
}
