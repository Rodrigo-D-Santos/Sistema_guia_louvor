import Link from "next/link";
import { notFound } from "next/navigation";
import { obterCulto } from "@/lib/db/cultos";
import { listarMusicas } from "@/lib/db/musicas";
import type { CultoItem } from "@/lib/db/schema";
import { formatarData } from "@/lib/dominio/datas";
import { TODOS_OS_TONS } from "@/lib/dominio/graus";
import { pode } from "@/lib/dominio/permissoes";
import { exigirContexto, obterDb } from "@/lib/servidor";
import { mudarOrdem, salvarItem, tirarItem } from "../acoes";
import { FormularioItem } from "../formularios";

export const dynamic = "force-dynamic";

export default async function TelaCulto({ params }: { params: Promise<{ igreja: string; id: string }> }) {
  const { igreja, id } = await params;
  const ctx = await exigirContexto(igreja);
  const culto = await obterCulto(obterDb(), ctx, id);
  if (!culto) notFound();

  const montar = pode(ctx.papel, "montar_culto");
  const ajustar = pode(ctx.papel, "editar_tom_item");
  const repertorio = montar ? await listarMusicas(obterDb(), ctx) : [];
  const tomOriginal = new Map(repertorio.map((m) => [m.id, m.tomOriginal]));

  const setlist = culto.itens.filter((i) => i.fonte === "setlist");
  const cifras = culto.itens.filter((i) => i.fonte === "cifra");
  const permissoes = { montar, ajustar, igreja: ctx.igrejaSlug, cultoId: culto.id };

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-6 py-10">
      <header className="flex flex-col gap-1">
        <Link href={`/${ctx.igrejaSlug}/cultos`} className="text-sm text-slate-500">
          ← Cultos
        </Link>
        <h1 className="text-2xl font-semibold">{culto.nome}</h1>
        <p className="text-sm text-slate-500">
          {formatarData(culto.data)}
          {culto.ocasiao ? ` · ${culto.ocasiao}` : ""}
        </p>
      </header>

      {culto.observacoes && (
        <p className="whitespace-pre-line rounded-lg bg-amber-50 p-4 text-sm text-amber-900">{culto.observacoes}</p>
      )}

      {(setlist.length > 0 || cifras.length === 0) && (
        <Lista titulo="Ordem do culto" itens={setlist} numerada editavel={permissoes} tomOriginal={tomOriginal} />
      )}
      {montar && (
        <FormularioItem
          igreja={ctx.igrejaSlug}
          cultoId={culto.id}
          tons={TODOS_OS_TONS}
          musicas={repertorio.map((m) => ({ id: m.id, titulo: m.titulo, tomOriginal: m.tomOriginal }))}
        />
      )}
      {cifras.length > 0 && (
        <Lista
          titulo={setlist.length > 0 ? "Cifras no documento do culto" : "Músicas (cifras do documento)"}
          itens={cifras}
          numerada={setlist.length === 0}
          editavel={{ ...permissoes, montar: false, ajustar: false }}
          tomOriginal={tomOriginal}
        />
      )}

      {culto.linkDocumento && (
        <a href={culto.linkDocumento} target="_blank" rel="noreferrer" className="text-sm text-indigo-700 underline">
          Abrir o documento original
        </a>
      )}
    </main>
  );
}

type Editavel = { montar: boolean; ajustar: boolean; igreja: string; cultoId: string };

function Lista({
  titulo,
  itens,
  numerada,
  editavel,
  tomOriginal,
}: {
  titulo: string;
  itens: CultoItem[];
  numerada: boolean;
  editavel: Editavel;
  tomOriginal: Map<string, string | null>;
}) {
  const { igreja, cultoId } = editavel;
  const ordenados = [...itens].sort((a, b) => a.posicao - b.posicao);
  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-medium text-slate-700">{titulo}</h2>
      {ordenados.length === 0 && <p className="text-sm text-slate-500">Nenhuma música ainda.</p>}
      {ordenados.length > 0 && (
        <ol className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
          {ordenados.map((item, i) => {
            const link = item.musicaId
              ? `/${igreja}/musicas/${item.musicaId}${item.tom ? `?tom=${encodeURIComponent(item.tom)}` : ""}`
              : null;
            const original = item.musicaId ? tomOriginal.get(item.musicaId) : null;
            return (
              <li key={item.id} className="flex flex-col gap-2 p-3">
                <div className="flex items-baseline gap-3">
                  {numerada && <span className="w-6 shrink-0 text-right text-sm text-slate-400">{i + 1}</span>}
                  {link ? (
                    <Link href={link} className="font-medium text-slate-900 hover:underline">
                      {item.tituloRegistrado}
                    </Link>
                  ) : (
                    <span className="text-slate-500">{item.tituloRegistrado}</span>
                  )}
                  <span className="ml-auto flex shrink-0 items-baseline gap-2 text-sm">
                    {item.cantor && <span className="text-slate-500">{item.cantor}</span>}
                    {item.tom && <span className="rounded bg-indigo-50 px-2 py-0.5 font-semibold text-indigo-700">{item.tom}</span>}
                    {!link && <span className="text-xs text-slate-400">fora do repertório</span>}
                  </span>
                </div>
                {item.observacao && <p className="pl-9 text-sm text-slate-500">{item.observacao}</p>}
                {(editavel.montar || editavel.ajustar) && (
                  <div className="flex flex-wrap items-center gap-2 pl-9 text-sm">
                    {editavel.ajustar && (
                      <form action={salvarItem.bind(null, igreja, cultoId, item.id)} className="flex flex-wrap items-center gap-2">
                        <select name="tom" defaultValue={item.tom ?? ""} className="rounded border border-slate-300 px-2 py-1">
                          <option value="">{original ? `Original (${original})` : "Tom"}</option>
                          {TODOS_OS_TONS.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                        <input
                          name="cantor"
                          defaultValue={item.cantor ?? ""}
                          placeholder="Quem canta"
                          className="w-32 rounded border border-slate-300 px-2 py-1"
                        />
                        <input type="hidden" name="observacao" value={item.observacao ?? ""} />
                        <button className="rounded border border-slate-300 px-2 py-1 hover:bg-slate-50">Salvar</button>
                      </form>
                    )}
                    {editavel.montar && (
                      <span className="ml-auto flex gap-1">
                        <form action={mudarOrdem.bind(null, igreja, cultoId, item.id, "subir")}>
                          <button disabled={i === 0} aria-label="Subir" className="rounded border border-slate-300 px-2 py-1 disabled:opacity-30">
                            ↑
                          </button>
                        </form>
                        <form action={mudarOrdem.bind(null, igreja, cultoId, item.id, "descer")}>
                          <button
                            disabled={i === ordenados.length - 1}
                            aria-label="Descer"
                            className="rounded border border-slate-300 px-2 py-1 disabled:opacity-30"
                          >
                            ↓
                          </button>
                        </form>
                        <form action={tirarItem.bind(null, igreja, cultoId, item.id)}>
                          <button className="rounded border border-red-200 px-2 py-1 text-red-700 hover:bg-red-50">Tirar</button>
                        </form>
                      </span>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
