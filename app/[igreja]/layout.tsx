import Link from "next/link";
import { exigirContexto } from "@/lib/servidor";

// Barra comum às telas de uma igreja: atalhos rápidos para repertório e cultos.
export default async function LayoutIgreja({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ igreja: string }>;
}) {
  const { igreja } = await params;
  const ctx = await exigirContexto(igreja);
  const base = `/${ctx.igrejaSlug}`;
  return (
    <>
      <nav className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center gap-1 px-6 py-2 text-sm">
          <Link href="/" className="mr-3 font-semibold text-slate-900">
            LouvorApp
          </Link>
          <Link href={`${base}/cultos`} className="rounded-md px-3 py-1.5 text-slate-700 hover:bg-slate-100">
            Cultos
          </Link>
          <Link href={`${base}/musicas`} className="rounded-md px-3 py-1.5 text-slate-700 hover:bg-slate-100">
            Músicas
          </Link>
          <span className="ml-auto truncate text-slate-400">{ctx.igrejaNome}</span>
        </div>
      </nav>
      {children}
    </>
  );
}
