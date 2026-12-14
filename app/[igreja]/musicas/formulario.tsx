"use client";

import { useActionState } from "react";
import { adicionarMusica, type EstadoFormulario } from "./acoes";

const campo = "rounded-md border border-slate-300 px-3 py-2";

export function FormularioMusica({ igreja }: { igreja: string }) {
  const [estado, acao, enviando] = useActionState<EstadoFormulario, FormData>(
    adicionarMusica.bind(null, igreja),
    {},
  );
  const v = estado.valores ?? {};

  return (
    <form action={acao} className="grid gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-6">
      <input name="titulo" defaultValue={v.titulo} placeholder="Título" required className={`${campo} sm:col-span-3`} />
      <input name="artista" defaultValue={v.artista} placeholder="Banda / cantor" className={`${campo} sm:col-span-3`} />
      <input name="tomOriginal" defaultValue={v.tomOriginal} placeholder="Tom original (ex.: D, F#m)" className={`${campo} sm:col-span-3`} />
      <input name="bpm" defaultValue={v.bpm} type="number" min={20} max={300} placeholder="BPM" className={`${campo} sm:col-span-2`} />
      <button
        type="submit"
        disabled={enviando}
        className="rounded-md bg-slate-900 px-4 py-2 text-white disabled:opacity-60 sm:col-span-1"
      >
        {enviando ? "…" : "Adicionar"}
      </button>
      {estado.erro && <p className="text-sm text-red-700 sm:col-span-6">{estado.erro}</p>}
    </form>
  );
}
