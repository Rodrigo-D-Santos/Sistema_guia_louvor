// Lembretes no celular: o líder escolhe as músicas e quem está na escala sabe o dia em que serve.
// Regras puras: quem é o líder, quando lembrar e o que dizer. O envio fica em lib/tarefas/lembretes.ts.

import { diaDaSemana } from "./datas";
import { FUNCOES, rotuloFuncao, type Funcao, type StatusEscala } from "./escala";

/** Quantos dias antes do culto o líder é lembrado (uma vez em cada etapa). */
export const ETAPAS = [21, 14, 7, 3, 1] as const;

/** Quantos dias antes do culto cada pessoa escalada é avisada. */
export const ETAPAS_ESCALA = [7, 1] as const;

/** Com esta quantidade na ordem do culto, o repertório conta como escolhido e os lembretes param. */
export const MUSICAS_MINIMAS = 3;

const DIA_MS = 24 * 60 * 60 * 1000;

/** Dias de `hoje` até `data` (as duas em "AAAA-MM-DD"); negativo se já passou. */
export function diasAte(hoje: string, data: string): number {
  return Math.round((Date.parse(`${data}T00:00:00Z`) - Date.parse(`${hoje}T00:00:00Z`)) / DIA_MS);
}

/** Soma dias a "AAAA-MM-DD". */
export function somarDias(data: string, dias: number): string {
  return new Date(Date.parse(`${data}T00:00:00Z`) + dias * DIA_MS).toISOString().slice(0, 10);
}

/**
 * Etapa em que o culto está, ou null se ainda é cedo ou já passou. Escala montada em cima da
 * hora cai direto na etapa atual: a 5 dias do culto vale a de 7, sem repetir as de 21 e 14.
 */
export function etapaDoLembrete(dias: number, etapas: readonly number[] = ETAPAS): number | null {
  if (dias < 0) return null;
  return [...etapas].reverse().find((e) => dias <= e) ?? null;
}

type NaEscala = { pessoaId: string; funcao: string; status: StatusEscala };

/**
 * Quem lidera o culto: os escalados como "Líder do time" (valor gravado "Ministro") que não
 * recusaram. Sem ninguém nessa função, vale quem está marcado como "à frente", se não recusou.
 * A função lembretes_candidatos (migração 0015) repete esta regra em SQL.
 */
export function lideresDoCulto(escala: NaEscala[], responsavelId: string | null): string[] {
  const ministros = escala.filter((e) => e.funcao === "Ministro");
  const ativos = ministros.filter((e) => e.status !== "recusado").map((e) => e.pessoaId);
  if (ativos.length > 0) return [...new Set(ativos)];
  if (!responsavelId || ministros.some((e) => e.pessoaId === responsavelId)) return [];
  return [responsavelId];
}

/** Endereço em que o líder escolhe as músicas do culto. */
export const caminhoEscolherMusicas = (igreja: string, cultoId: string) => `/${igreja}/cultos/${cultoId}/sugestoes`;

/** Endereço do culto: músicas, escala e os botões "Confirmo" e "Não posso". */
export const caminhoCulto = (igreja: string, cultoId: string) => `/${igreja}/cultos/${cultoId}`;

const quando = (dias: number) => (dias === 0 ? "hoje" : dias === 1 ? "amanhã" : `daqui a ${dias} dias`);
const diaMes = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const faltam = (musicas: number) =>
  musicas === 0
    ? "Nenhuma música escolhida ainda."
    : `${musicas === 1 ? "Só 1 música escolhida" : `Só ${musicas} músicas escolhidas`} até agora.`;

export type DadosLembrete = { nome: string; data: string; musicas: number; hoje: string };

/** Título e texto da notificação no celular. */
export function textoLembrete(d: DadosLembrete): { titulo: string; corpo: string } {
  return {
    titulo: "Escolha as músicas do culto",
    corpo: `${d.nome}, ${diaDaSemana(d.data)} ${diaMes(d.data)} (${quando(diasAte(d.hoje, d.data))}). ${faltam(d.musicas)}`,
  };
}

const juntar = (nomes: string[]) => (nomes.length < 2 ? nomes.join("") : `${nomes.slice(0, -1).join(", ")} e ${nomes.at(-1)}`);

export type DadosEscala = DadosLembrete & { funcoes: string[]; aConfirmar: boolean };

/** Aviso a quem está na escala: o dia, o que faz e, se já houver, as músicas para conferir. */
export function textoEscala(d: DadosEscala): { titulo: string; corpo: string } {
  const dias = diasAte(d.hoje, d.data);
  const dia = `${diaDaSemana(d.data)}, ${diaMes(d.data)}`;
  const funcoes = [...d.funcoes].sort((a, b) => FUNCOES.indexOf(a as Funcao) - FUNCOES.indexOf(b as Funcao)).map(rotuloFuncao);
  const musicas =
    d.musicas === 0 ? "As músicas ainda não foram escolhidas." : d.musicas === 1 ? "Já tem 1 música: confira." : `Já tem ${d.musicas} músicas: confira.`;
  return {
    titulo: dias === 0 ? "Hoje você está na escala" : dias === 1 ? "Amanhã você está na escala" : `Você está na escala de ${dia}`,
    corpo: `${d.nome}${dias <= 1 ? ` (${dia})` : ""}: ${juntar(funcoes)}. ${musicas}${d.aConfirmar ? " Toque para confirmar se pode." : ""}`,
  };
}

/** Mensagem para quem monta a escala mandar pelo WhatsApp a um líder sem avisos no celular. */
export function textoLembreteWhatsapp(d: DadosLembrete & { lider: string; link: string }): string {
  return `Oi, ${d.lider}! Você lidera o louvor em *${d.nome}*, ${diaDaSemana(d.data)} ${diaMes(d.data)} (${quando(diasAte(d.hoje, d.data))}). ${faltam(d.musicas)} Escolha por aqui: ${d.link}`;
}

/** Domingos do mês ("AAAA-MM"), de `hoje` em diante, que ainda não têm culto. */
export function domingosSemCulto(mes: string, hoje: string, datasComCulto: string[]): string[] {
  const livres: string[] = [];
  for (let d = `${mes}-01`; d.startsWith(mes); d = somarDias(d, 1)) {
    if (d >= hoje && diaDaSemana(d) === "domingo" && !datasComCulto.includes(d)) livres.push(d);
  }
  return livres;
}
