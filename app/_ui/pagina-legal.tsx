import Link from "next/link";

// Moldura das páginas públicas (privacidade e termos), abertas sem login.
export function PaginaLegal({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-4 px-5 py-10 text-slate-800">
      <Link href="/" className="text-lg font-semibold">
        Louvor<span className="text-indigo-600">App</span>
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight">{titulo}</h1>
      <div className="flex flex-col gap-3 leading-relaxed [&_h2]:mt-2 [&_h2]:font-semibold [&_ul]:list-disc [&_ul]:pl-5">{children}</div>
      <p className="mt-4 text-sm text-slate-500">Atualizado em 16 de dezembro de 2026.</p>
    </main>
  );
}
