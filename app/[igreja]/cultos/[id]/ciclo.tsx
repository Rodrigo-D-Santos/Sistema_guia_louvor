"use client";

// Peças do ciclo do culto: avisar a equipe (RF-27), duplicar (RF-10) e encerrar com os tons
// realmente tocados (RF-16).

import { useActionState, useState } from "react";
import { diaDaSemana } from "@/lib/dominio/datas";
import { duplicar, encerrar, type EstadoFormulario } from "../acoes";

const campo = "min-h-11 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-base";
const principal = "min-h-11 rounded-lg bg-indigo-600 px-4 font-medium text-white disabled:opacity-60";

/**
 * O app não envia mensagem sozinho: monta o texto e a pessoa escolhe o grupo.
 * No celular usa o compartilhar do sistema; no computador, WhatsApp Web ou copiar.
 */
export function AvisarEquipe({ texto, whatsapp }: { texto: string; whatsapp: string }) {
  const [copiado, setCopiado] = useState(false);
  async function compartilhar() {
    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await navigator.share({ text: texto });
        return;
      } catch {
        // Cancelado ou indisponível: cai para o WhatsApp.
      }
    }
    window.open(whatsapp, "_blank", "noopener");
  }
  async function copiar() {
    await navigator.clipboard.writeText(texto);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2500);
  }
  return (
    <details className="rounded-xl border border-emerald-200 bg-white p-4">
      <summary className="cursor-pointer font-medium text-emerald-800">Avisar a equipe</summary>
      <pre className="my-3 max-h-64 overflow-auto whitespace-pre-wrap rounded-lg bg-slate-50 p-3 font-sans text-sm text-slate-700">{texto}</pre>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={compartilhar} className="min-h-11 rounded-lg bg-emerald-600 px-4 font-medium text-white">
          Enviar (WhatsApp…)
        </button>
        <button type="button" onClick={copiar} className="min-h-11 rounded-lg border border-slate-300 bg-white px-4 text-sm">
          {copiado ? "✓ Copiado" : "Copiar texto"}
        </button>
      </div>
    </details>
  );
}

export function FormularioDuplicar({ igreja, cultoId, dataSugerida, ocasiao }: { igreja: string; cultoId: string; dataSugerida: string; ocasiao: string | null }) {
  const [estado, acao, enviando] = useActionState<EstadoFormulario, FormData>(duplicar.bind(null, igreja, cultoId), {});
  const [data, setData] = useState(dataSugerida);
  return (
    <details className="rounded-xl border border-slate-200 bg-white p-4">
      <summary className="cursor-pointer font-medium text-indigo-800">Usar como base para outro culto</summary>
      <p className="my-2 text-sm text-slate-600">
        Cria um culto novo com a mesma ordem, os tons e quem canta. A escala não é copiada.
      </p>
      <form action={acao} className="flex flex-col gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-sm text-slate-600">Data do novo culto</span>
          <span className="flex items-center gap-3">
            <input name="data" type="date" required value={data} onChange={(e) => setData(e.target.value)} className={`${campo} max-w-48`} />
            <span className="font-medium capitalize text-slate-700">{diaDaSemana(data) ?? ""}</span>
          </span>
        </label>
        <input name="ocasiao" defaultValue={ocasiao ?? ""} placeholder="Ocasião (opcional)" aria-label="Ocasião" className={campo} />
        <button disabled={enviando} className={principal}>{enviando ? "Criando…" : "Criar culto a partir deste"}</button>
        {estado.erro && <p className="text-sm text-red-700">{estado.erro}</p>}
      </form>
    </details>
  );
}

export function FormularioEncerrar({
  igreja,
  cultoId,
  itens,
}: {
  igreja: string;
  cultoId: string;
  itens: { id: string; titulo: string; tom: string | null; cantor: string | null }[];
}) {
  const [estado, acao, enviando] = useActionState<EstadoFormulario, FormData>(encerrar.bind(null, igreja, cultoId), {});
  return (
    <details className="rounded-xl border border-indigo-200 bg-white p-4">
      <summary className="cursor-pointer font-medium text-indigo-800">Encerrar culto e guardar o histórico</summary>
      <p className="my-2 text-sm text-slate-600">
        Confira o tom em que cada música foi tocada (se mudou na hora, corrija aqui). Depois de encerrado, a ordem e os
        tons viram histórico e alimentam os tons de cada pessoa.
      </p>
      <form action={acao} className="flex flex-col gap-2">
        {itens.map((item, i) => (
          <label key={item.id} className="flex items-center gap-3 border-b border-slate-100 py-1 last:border-0">
            <span className="min-w-0 flex-1 text-sm">
              <span className="text-slate-400">{i + 1}.</span> {item.titulo}
              {item.cantor && <span className="block text-xs text-slate-500">{item.cantor}</span>}
            </span>
            <input
              name={`tocado:${item.id}`}
              defaultValue={item.tom ?? ""}
              placeholder="tom"
              aria-label={`Tom tocado em ${item.titulo}`}
              className="min-h-10 w-20 rounded-lg border border-slate-300 px-2 text-center"
            />
          </label>
        ))}
        <button disabled={enviando} className={principal}>{enviando ? "Encerrando…" : "Encerrar culto"}</button>
        {estado.erro && <p className="text-sm text-red-700">{estado.erro}</p>}
      </form>
    </details>
  );
}
