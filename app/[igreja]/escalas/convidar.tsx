"use client";

import { useActionState, useState } from "react";
import { ROTULO_PAPEL, RESUMO_PAPEL } from "@/lib/dominio/convite";
import type { Papel } from "@/lib/db/schema";
import type { EstadoConvite } from "./acoes";

const PAPEIS: Papel[] = ["musico", "cantor", "lider", "leitor", "administrador"];

// Gera o link de convite e oferece copiar ou mandar pelo WhatsApp.
export function Convidar({
  acao,
  semAcesso,
  igrejaNome,
}: {
  acao: (anterior: EstadoConvite, dados: FormData) => Promise<EstadoConvite>;
  semAcesso: { id: string; nome: string; funcoes: string[] }[];
  igrejaNome: string;
}) {
  const [estado, enviar, enviando] = useActionState(acao, {});
  const [copiado, setCopiado] = useState(false);
  const link = estado.codigo && typeof location !== "undefined" ? `${location.origin}/convite/${estado.codigo}` : null;
  const texto = link ? `Você foi convidado para a equipe de louvor da ${igrejaNome} no LouvorApp. Entre por este link (vale por 14 dias, uma vez): ${link}` : "";

  return (
    <div className="flex flex-col gap-3">
      <form action={enviar} className="flex flex-col gap-2">
        <label className="flex flex-col gap-1 text-sm">
          Quem
          <select name="pessoa" defaultValue="" className="min-h-10 rounded-lg border border-slate-300 bg-white px-2">
            <option value="">Pessoa nova (o nome vem da conta Google)</option>
            {semAcesso.map((p) => (
              <option key={p.id} value={p.id}>{p.nome}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Acesso
          <select name="papel" defaultValue="musico" className="min-h-10 rounded-lg border border-slate-300 bg-white px-2">
            {PAPEIS.map((p) => (
              <option key={p} value={p}>{ROTULO_PAPEL[p]}: {RESUMO_PAPEL[p]}</option>
            ))}
          </select>
        </label>
        <button disabled={enviando} className="flex min-h-10 items-center justify-center self-start rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white disabled:opacity-60">
          {enviando ? "Gerando…" : "Gerar link de convite"}
        </button>
        {estado.erro && <p role="alert" className="text-sm text-red-700">{estado.erro}</p>}
      </form>
      {link && (
        <div role="status" className="flex flex-col gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">
          <span>✓ Link pronto. Mande só para a pessoa convidada: ele vale uma vez, por 14 dias.</span>
          <code className="break-all rounded bg-white px-2 py-1 text-xs text-slate-700">{link}</code>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(link);
                setCopiado(true);
              }}
              className="min-h-10 rounded-lg border border-emerald-300 bg-white px-3"
            >
              {copiado ? "Copiado ✓" : "Copiar link"}
            </button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(texto)}`}
              target="_blank"
              rel="noreferrer"
              className="flex min-h-10 items-center rounded-lg bg-emerald-600 px-3 font-medium text-white"
            >
              Mandar no WhatsApp
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
