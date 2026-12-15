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

/** Hoje no horário de Brasília, em "AAAA-MM-DD". */
export function hojeEmBrasilia(agora: Date = new Date()): string {
  return new Date(agora.getTime() - 3 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/** Partes curtas para o "calendário" das listas: { dia: "20", mes: "dez", semana: "dom" }. */
export function partesData(iso: string): { dia: string; mes: string; semana: string } {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return { dia: "?", mes: "", semana: "" };
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return { dia: m[3], mes: MESES[d.getUTCMonth()], semana: DIAS[d.getUTCDay()].slice(0, 3) };
}

/** Dia da semana de "AAAA-MM-DD" ("domingo", "quarta"...), sem depender do fuso; null se inválida. */
export function diaDaSemana(iso: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  if (Number.isNaN(d.getTime()) || d.getUTCDate() !== Number(m[3])) return null;
  return DIAS[d.getUTCDay()];
}

/** Nome padrão quando a pessoa só escolhe a data: "Culto de domingo", ou a ocasião informada. */
export function nomePadraoCulto(iso: string, ocasiao?: string | null): string {
  if (ocasiao && ocasiao.trim()) return ocasiao.trim();
  const dia = diaDaSemana(iso);
  return dia ? `Culto de ${dia}` : "Culto";
}

/** Atalhos de ocasião oferecidos no Novo culto (texto livre também é aceito). */
export const OCASIOES = ["Santa Ceia", "Primícias", "Família", "Missões", "Cura e libertação"] as const;
