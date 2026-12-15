import Link from "next/link";
import { buscarNoCatalogo, type FaixaCatalogo } from "@/lib/catalogo/deezer";
import { listarMusicas } from "@/lib/db/musicas";
import { pode } from "@/lib/dominio/permissoes";
import { exigirContexto, obterDb } from "@/lib/servidor";
import { importarFaixa } from "./acoes";

export const dynamic = "force-dynamic";

const normalizar = (t: string) =>
  t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\(.*?\)|\[.*?\]/g, "").replace(/\s+/g, " ").trim();

export default async function Catalogo({
  params,
  searchParams,
}: {
  params: Promise<{ igreja: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { igreja } = await params;
  const termo = (await searchParams).q?.trim() ?? "";
  const ctx = await exigirContexto(igreja);
  const importar = pode(ctx.papel, "editar_repertorio");

  let faixas: FaixaCatalogo[] = [];
  let erro: string | null = null;
  if (termo) {
    try {
      faixas = await buscarNoCatalogo(termo);
    } catch {
      erro = "O catálogo não respondeu agora. Tente de novo em instantes.";
    }
  }
  // Marca o que já está no repertório (mesmo nome, ignorando acento e "(Ao Vivo)").
  const repertorio = new Map((await listarMusicas(obterDb(), ctx)).map((m) => [normalizar(m.titulo), m.id]));

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-6">
      <header className="flex flex-col gap-1">
        <Link href={`/${ctx.igrejaSlug}/musicas`} className="text-sm text-slate-500">
          ← Músicas
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">Buscar no catálogo</h1>
        <p className="text-sm text-slate-500">
          Músicas conhecidas e atuais, pela Deezer. Ao adicionar, vêm nome, artista, capa, BPM e o link para ouvir; a
          letra e a cifra você cola depois.
        </p>
      </header>

      <form role="search" className="sticky top-12 z-10 -mx-4 flex gap-2 bg-slate-50/95 px-4 py-2 backdrop-blur">
        <input
          name="q"
          type="search"
          defaultValue={termo}
          autoFocus={!termo}
          placeholder="Nome da música ou artista"
          aria-label="Buscar no catálogo"
          className="min-h-11 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-base"
        />
        <button className="min-h-11 rounded-lg bg-slate-900 px-4 text-white">Buscar</button>
      </form>

      {erro && <p className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{erro}</p>}
      {termo && !erro && faixas.length === 0 && <p className="text-sm text-slate-500">Nada encontrado para “{termo}”.</p>}

      {faixas.length > 0 && (
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
          {faixas.map((f) => {
            const existente = repertorio.get(normalizar(f.titulo));
            return (
              <li key={f.id} className="flex min-h-20 items-center gap-3 px-4 py-2">
                {f.capa ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={f.capa} alt="" width={56} height={56} loading="lazy" className="h-14 w-14 shrink-0 rounded-lg object-cover" />
                ) : (
                  <span className="h-14 w-14 shrink-0 rounded-lg bg-slate-100" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">
                    {f.titulo}
                    {f.versao && <span className="font-normal text-slate-500"> · {f.versao}</span>}
                  </span>
                  <span className="block truncate text-sm text-slate-500">
                    {[f.artista, f.album, f.bpm ? `${f.bpm} BPM` : null].filter(Boolean).join(" · ")}
                  </span>
                  <a href={f.link} target="_blank" rel="noreferrer" className="text-xs text-indigo-700 underline">
                    Ouvir na Deezer ↗
                  </a>
                </span>
                {existente ? (
                  <Link
                    href={`/${ctx.igrejaSlug}/musicas/${existente}`}
                    className="shrink-0 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-600"
                  >
                    Já no repertório
                  </Link>
                ) : (
                  importar && (
                    <form action={importarFaixa.bind(null, ctx.igrejaSlug, f.id)}>
                      <button className="min-h-10 shrink-0 rounded-lg bg-indigo-600 px-3 text-sm font-medium text-white">
                        Adicionar
                      </button>
                    </form>
                  )
                )}
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
