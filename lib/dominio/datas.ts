// Datas de culto são "date" (sem hora) no banco: chegam como "AAAA-MM-DD".
// Formatar sem passar por Date evita o dia "voltar" por causa do fuso.

const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

export function formatarData(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  const [, a, mes, d] = m;
  const dia = new Date(Date.UTC(Number(a), Number(mes) - 1, Number(d))).getUTCDay();
  return `${DIAS[dia]}, ${d}/${mes}/${a}`;
}

/** Próximo domingo (ou hoje, se for domingo) no horário de Brasília, em "AAAA-MM-DD". */
export function proximoDomingo(agora: Date = new Date()): string {
  const brasilia = new Date(agora.getTime() - 3 * 60 * 60 * 1000);
  const faltam = (7 - brasilia.getUTCDay()) % 7;
  return new Date(brasilia.getTime() + faltam * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}
