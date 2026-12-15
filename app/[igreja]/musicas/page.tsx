import Link from "next/link";
import { resumoDeUso } from "@/lib/db/cultos";
import { listarMusicas } from "@/lib/db/musicas";
import { formatarData } from "@/lib/dominio/datas";
import { pode } from "@/lib/dominio/permissoes";
import { exigirContexto, obterDb } from "@/lib/servidor";
import { FormularioMusica } from "./formulario";

export const dynamic = "force-dynamic";

// Compara sem acento e sem maiúsculas ("pra onde" acha "Pra Onde Iremos Nós").
const normalizar = (t: string) =>
  t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export default async function Musicas({
  params,
  searchParams,
}: {
  params: Promise<{ igreja: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { igreja } = await params;
  const busca = (await searchParams).q?.trim() ?? "";
  const ctx = await exigirContexto(igreja);
  const [todas, uso] = await Promise.all([listarMusicas(obterDb(), ctx), resumoDeUso(obterDb(), ctx)]);
  const termo = normalizar(busca);
  const lista = termo
    ? todas.filter((m) => normalizar(`${m.titulo} ${m.artista ?? ""}`).includes(termo))
    : todas;

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-8 px-6 py-10">
      <header className="flex flex-col gap-1">
        <Link href="/" className="text-sm text-slate-500">
          ← Minhas igrejas
        </Link>
        <h1 className="text-2xl font-semibold">Músicas · {ctx.igrejaNome}</h1>
        <p className="text-sm text-slate-500">
          {todas.length} {todas.length === 1 ? "música" : "músicas"} no repertório
        </p>
      </header>

      <form className="flex gap-2" role="search">
        <input
          name="q"
          defaultValue={busca}
          placeholder="Buscar por nome ou artista"
          className="flex-1 rounded-md border border-slate-300 px-3 py-2"
        />
        <button className="rounded-md bg-slate-900 px-4 py-2 text-white">Buscar</button>
        {busca && (
          <Link href={`/${ctx.igrejaSlug}/musicas`} className="self-center text-sm text-slate-500">
            Limpar
          </Link>
        )}
      </form>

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
                <span className="block text-right text-xs text-slate-400">
                  {uso.get(m.id)
                    ? `${uso.get(m.id)!.vezes}× · última ${formatarData(uso.get(m.id)!.ultima).split(", ")[1]}`
                    : "nunca tocada"}
                </span>
              </p>
            </Link>
          </li>
        ))}
        {lista.length === 0 && (
          <li className="p-4 text-slate-500">{busca ? `Nada encontrado para "${busca}".` : "Nenhuma música cadastrada ainda."}</li>
        )}
      </ul>
    </main>
  );
}
