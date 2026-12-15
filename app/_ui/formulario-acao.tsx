"use client";

import { useActionState } from "react";

type Estado = { erro?: string; ok?: string };

// Formulário com retorno visível (salvando… / salvo / erro), para qualquer ação de servidor.
export function FormularioAcao({
  acao,
  rotulo,
  children,
  className = "",
}: {
  acao: (anterior: Estado, dados: FormData) => Promise<Estado>;
  rotulo: string;
  children: React.ReactNode;
  className?: string;
}) {
  const [estado, enviar, enviando] = useActionState<Estado, FormData>(acao, {});
  return (
    <form action={enviar} className={`flex flex-col gap-3 ${className}`}>
      {children}
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={enviando}
          className="min-h-11 rounded-lg bg-indigo-600 px-5 font-medium text-white disabled:opacity-60"
        >
          {enviando ? "Salvando…" : rotulo}
        </button>
        <span role="status" className={`text-sm ${estado.erro ? "text-red-700" : "text-emerald-700"}`}>
          {!enviando && (estado.erro ?? estado.ok)}
        </span>
      </div>
    </form>
  );
}
