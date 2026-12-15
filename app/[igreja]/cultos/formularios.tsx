"use client";

import { useActionState, useState } from "react";
import { diaDaSemana, OCASIOES } from "@/lib/dominio/datas";
import { novoCulto, type EstadoAdicao, type EstadoFormulario } from "./acoes";

const campo = "min-h-11 w-full min-w-0 max-w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base";

// Novo culto: só a data é obrigatória. O dia da semana aparece na hora; a ocasião é um atalho
// opcional (ou texto livre) e, sem nome, o culto se chama pela ocasião ou "Culto de <dia>".
export function FormularioCulto({ igreja, dataSugerida }: { igreja: string; dataSugerida: string }) {
  const [estado, acao, enviando] = useActionState<EstadoFormulario, FormData>(novoCulto.bind(null, igreja), {});
  const v = estado.valores ?? {};
  const [data, setData] = useState(v.data ?? dataSugerida);
  const [ocasiao, setOcasiao] = useState(v.ocasiao ?? "");
  const dia = diaDaSemana(data);
  return (
    <form action={acao} className="flex min-w-0 flex-col gap-3">
      <label className="flex flex-col gap-1">
        <span className="text-sm text-slate-600">Data</span>
        <span className="flex items-center gap-3">
          <input name="data" type="date" required value={data} onChange={(e) => setData(e.target.value)} className={`${campo} max-w-48`} />
          <span className="text-base font-medium capitalize text-slate-700" aria-live="polite">{dia ?? ""}</span>
        </span>
      </label>
      <div className="flex flex-col gap-1">
        <span className="text-sm text-slate-600">Ocasião (opcional)</span>
        <div className="flex flex-wrap gap-2">
          {OCASIOES.map((o) => (
            <button
              key={o}
              type="button"
              onClick={() => setOcasiao(ocasiao === o ? "" : o)}
              aria-pressed={ocasiao === o}
              className={`min-h-10 rounded-full border px-3 text-sm ${
                ocasiao === o ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-300 bg-white text-slate-700"
              }`}
            >
              {o}
            </button>
          ))}
        </div>
        <input
          name="ocasiao"
          value={ocasiao}
          onChange={(e) => setOcasiao(e.target.value)}
          placeholder="Ou escreva: Culto de Natal, Batismo…"
          className={campo}
        />
      </div>
      <details className="text-sm">
        <summary className="cursor-pointer text-slate-500">Dar outro nome</summary>
        <input name="nome" defaultValue={v.nome} placeholder={ocasiao || (dia ? `Culto de ${dia}` : "Nome")} className={`${campo} mt-2`} />
      </details>
      <button type="submit" disabled={enviando} className="min-h-12 rounded-lg bg-indigo-600 px-4 font-medium text-white disabled:opacity-60">
        {enviando ? "Criando…" : "Criar e montar repertório"}
      </button>
      {estado.erro && <p className="text-sm text-red-700">{estado.erro}</p>}
    </form>
  );
}

/** Botão de um toque da busca do culto. A ação já vem amarrada ao item escolhido. */
export function BotaoAdicionar({ acao, rotulo = "Adicionar" }: { acao: () => Promise<EstadoAdicao>; rotulo?: string }) {
  const [estado, executar, enviando] = useActionState<EstadoAdicao, FormData>(() => acao(), {});
  return (
    <form action={executar} className="flex shrink-0 flex-col items-end">
      <button
        disabled={enviando}
        className={`min-h-10 rounded-lg px-3 text-sm font-medium disabled:opacity-60 ${
          estado.ok ? "border border-emerald-300 bg-emerald-50 text-emerald-800" : "bg-indigo-600 text-white"
        }`}
      >
        {enviando ? "…" : estado.ok ? "✓ De novo" : rotulo}
      </button>
      {estado.erro && <span className="max-w-40 text-right text-xs text-red-700">{estado.erro}</span>}
    </form>
  );
}
