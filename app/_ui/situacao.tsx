import { ROTULO_SITUACAO, type Situacao } from "@/lib/dominio/musica";

const COR: Record<Situacao, string> = {
  nao_tirada: "bg-slate-100 text-slate-600",
  em_andamento: "bg-amber-100 text-amber-800",
  tirada: "bg-emerald-100 text-emerald-800",
  revisada: "bg-indigo-100 text-indigo-800",
};

/** Selo com a situação do arranjo (RF-11/RF-28). */
export function SeloSituacao({ situacao }: { situacao: Situacao }) {
  return <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${COR[situacao]}`}>{ROTULO_SITUACAO[situacao]}</span>;
}
