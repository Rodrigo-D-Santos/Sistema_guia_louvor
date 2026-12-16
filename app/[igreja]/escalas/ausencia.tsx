"use client";

import { useActionState } from "react";
import type { EstadoAusencia } from "./acoes";

// Formulário "Não posso nestes dias". Só a data inicial = um dia só.
export function FormAusencia({ acao, hoje }: { acao: (a: EstadoAusencia, d: FormData) => Promise<EstadoAusencia>; hoje: string }) {
  const [estado, enviar, enviando] = useActionState(acao, {});
  return (
    <form action={enviar} className="flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-2">
        <label className="flex flex-col gap-1 text-sm">
          De
          <input type="date" name="inicio" required min={hoje} className="min-h-10 rounded-lg border border-slate-300 bg-white px-2" />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Até (opcional)
          <input type="date" name="fim" min={hoje} className="min-h-10 rounded-lg border border-slate-300 bg-white px-2" />
        </label>
      </div>
      <input name="motivo" maxLength={120} placeholder="Motivo (opcional, ex.: viagem)" aria-label="Motivo" className="min-h-10 rounded-lg border border-slate-300 px-3" />
      <button disabled={enviando} className="flex min-h-10 items-center justify-center self-start rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white disabled:opacity-60">
        {enviando ? "Salvando…" : "Marcar"}
      </button>
      {estado.ok && <p role="status" className="text-sm text-emerald-700">✓ Salvo. O líder vai ver isso ao montar a escala.</p>}
      {estado.erro && <p role="alert" className="text-sm text-red-700">{estado.erro}</p>}
    </form>
  );
}
