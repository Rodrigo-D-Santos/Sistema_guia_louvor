import Link from "next/link";
import { ROTULO_TEMA, type Ritmo, type Tema } from "@/lib/dominio/classificacao";

export const pilula = (ativo: boolean) =>
  `flex min-h-9 shrink-0 items-center rounded-full border px-3 text-sm ${
    ativo ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-300 bg-white text-slate-700"
  }`;

/** Linha de música das telas de sugestão e de explorar: nome, ritmo, temas, motivos e a ação à direita. */
export function LinhaSugestao({
  titulo,
  artista,
  href,
  ouvir,
  ritmo,
  temas,
  detalhe,
  children,
}: {
  titulo: string;
  artista: string | null;
  /** Ficha da igreja, quando existe. */
  href?: string;
  /** Link externo para ouvir, quando ainda não há ficha. */
  ouvir?: string;
  ritmo: Ritmo | null;
  temas: string[];
  detalhe?: string;
  children?: React.ReactNode;
}) {
  return (
    <li className="flex min-h-16 items-center gap-3 px-4 py-3">
      <span className="min-w-0 flex-1">
        {href ? (
          <Link href={href} className="block font-medium hover:underline">{titulo}</Link>
        ) : (
          <span className="block font-medium">{titulo}</span>
        )}
        {artista && <span className="block truncate text-sm text-slate-500">{artista}</span>}
        <span className="mt-1 flex flex-wrap gap-1 text-xs">
          {ritmo && (
            <span className={`rounded-full px-2 py-0.5 ${ritmo === "animada" ? "bg-amber-100 text-amber-900" : "bg-indigo-100 text-indigo-900"}`}>
              {ritmo === "animada" ? "Rápida" : "Lenta"}
            </span>
          )}
          {temas.slice(0, 3).map((t) => (
            <span key={t} className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-700">{ROTULO_TEMA[t as Tema] ?? t}</span>
          ))}
        </span>
        {detalhe && <span className="mt-1 block text-xs text-slate-500">{detalhe}</span>}
        {ouvir && (
          <a href={ouvir} target="_blank" rel="noreferrer" className="mt-1 inline-block text-xs text-indigo-700 underline">Ouvir ↗</a>
        )}
      </span>
      {children}
    </li>
  );
}
