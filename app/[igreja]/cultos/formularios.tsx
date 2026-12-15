"use client";

import { useActionState } from "react";
import { novoCulto, novoItem, type EstadoFormulario } from "./acoes";

const campo = "min-h-11 w-full min-w-0 max-w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base";

export function FormularioCulto({ igreja, dataSugerida }: { igreja: string; dataSugerida: string }) {
  const [estado, acao, enviando] = useActionState<EstadoFormulario, FormData>(novoCulto.bind(null, igreja), {});
  const v = estado.valores ?? {};
  return (
    <form action={acao} className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-6">
      <input name="data" type="date" required defaultValue={v.data ?? dataSugerida} className={`${campo} sm:col-span-2`} />
      <input name="nome" required defaultValue={v.nome ?? "Culto de domingo"} placeholder="Nome" className={`${campo} sm:col-span-4`} />
      <input name="ocasiao" defaultValue={v.ocasiao} placeholder="Ocasião (opcional: Santa Ceia, Natal…)" className={`${campo} sm:col-span-5`} />
      <button type="submit" disabled={enviando} className="min-h-11 rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white disabled:opacity-60 sm:col-span-1">
        {enviando ? "…" : "Criar"}
      </button>
      {estado.erro && <p className="text-sm text-red-700 sm:col-span-6">{estado.erro}</p>}
    </form>
  );
}

export function FormularioItem({
  igreja,
  cultoId,
  musicas,
  tons,
}: {
  igreja: string;
  cultoId: string;
  musicas: { id: string; titulo: string; tomOriginal: string | null }[];
  tons: string[];
}) {
  const [estado, acao, enviando] = useActionState<EstadoFormulario, FormData>(novoItem.bind(null, igreja, cultoId), {});
  const v = estado.valores ?? {};
  return (
    <form action={acao} className="grid min-w-0 grid-cols-1 gap-3 rounded-lg border border-dashed border-slate-300 p-3 sm:grid-cols-6 sm:p-4">
      <select name="musicaId" aria-label="Música do repertório" required defaultValue={v.musicaId ?? ""} className={`${campo} truncate sm:col-span-6`}>
        <option value="" disabled>
          Escolha uma música do repertório…
        </option>
        {musicas.map((m) => (
          <option key={m.id} value={m.id}>
            {m.titulo}
            {m.tomOriginal ? ` (${m.tomOriginal})` : ""}
          </option>
        ))}
      </select>
      <select name="tom" aria-label="Tom" defaultValue={v.tom ?? ""} className={`${campo} sm:col-span-2`}>
        <option value="">Tom (original)</option>
        {tons.map((t) => (
          <option key={t} value={t}>
            {t}
          </option>
        ))}
      </select>
      <input name="cantor" aria-label="Quem canta" defaultValue={v.cantor} placeholder="Quem canta" className={`${campo} sm:col-span-3`} />
      <button type="submit" disabled={enviando} className="min-h-11 rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white disabled:opacity-60 sm:col-span-1">
        {enviando ? "…" : "Adicionar"}
      </button>
      {estado.erro && <p className="text-sm text-red-700 sm:col-span-6">{estado.erro}</p>}
    </form>
  );
}
