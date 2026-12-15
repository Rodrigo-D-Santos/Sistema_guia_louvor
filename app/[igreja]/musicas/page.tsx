import Link from "next/link";
import { listarMusicas } from "@/lib/db/musicas";
import { pode } from "@/lib/dominio/permissoes";
import { exigirContexto, obterDb } from "@/lib/servidor";
import { FormularioMusica } from "./formulario";

export const dynamic = "force-dynamic";

export default async function Musicas({ params }: { params: Promise<{ igreja: string }> }) {
  const { igreja } = await params;
  const ctx = await exigirContexto(igreja);
  const lista = await listarMusicas(obterDb(), ctx);

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-8 px-6 py-10">
      <header className="flex flex-col gap-1">
        <Link href="/" className="text-sm text-slate-500">
          ← Minhas igrejas
        </Link>
        <h1 className="text-2xl font-semibold">Músicas · {ctx.igrejaNome}</h1>
        <p className="text-sm text-slate-500">
          {lista.length} {lista.length === 1 ? "música" : "músicas"} no repertório
        </p>
      </header>

      {pode(ctx.papel, "editar_repertorio") && <FormularioMusica igreja={ctx.igrejaSlug} />}

      <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
        {lista.map((m) => (
          <li key={m.id}>
            <Link
              href={`/${ctx.igrejaSlug}/musicas/${m.id}`}
              className="flex items-baseline justify-between gap-4 p-4 hover:bg-slate-50"
            >
              <div>
                <p className="font-medium">{m.titulo || "Sem título"}</p>
                {m.artista && <p className="text-sm text-slate-500">{m.artista}</p>}
              </div>
              <p className="shrink-0 text-sm text-slate-600">
                {m.tomOriginal ? `Tom ${m.tomOriginal}` : "Tom a definir"}
                {m.bpm ? ` · ${m.bpm} BPM` : ""}
              </p>
            </Link>
          </li>
        ))}
        {lista.length === 0 && <li className="p-4 text-slate-500">Nenhuma música cadastrada ainda.</li>}
      </ul>
    </main>
  );
}
