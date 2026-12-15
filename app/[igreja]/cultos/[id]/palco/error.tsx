"use client";

// Se o palco falhar no aparelho, mostra o motivo (para diagnóstico) e deixa tentar de novo,
// em vez da tela genérica "This page couldn't load".

export default function ErroNoPalco({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="flex h-dvh flex-col items-center justify-center gap-4 bg-slate-950 px-6 text-center text-white">
      <h1 className="text-2xl font-semibold">O palco não abriu</h1>
      <p className="max-w-md break-words text-sm text-slate-300">
        Motivo: {error.message || "desconhecido"}
        {error.digest ? ` (${error.digest})` : ""}
      </p>
      <div className="flex gap-3">
        <button type="button" onClick={() => reset()} className="min-h-12 rounded-xl bg-indigo-600 px-4 font-semibold">
          Tentar de novo
        </button>
        <button type="button" onClick={() => window.location.reload()} className="min-h-12 rounded-xl border border-slate-500 px-4">
          Recarregar
        </button>
      </div>
    </main>
  );
}
