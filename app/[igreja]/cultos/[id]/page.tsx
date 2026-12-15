import Link from "next/link";
import { notFound } from "next/navigation";
import { SeloTom } from "@/app/_ui/tom";
import { obterCulto } from "@/lib/db/cultos";
import { listarMusicas } from "@/lib/db/musicas";
import type { CultoItem } from "@/lib/db/schema";
import { formatarData } from "@/lib/dominio/datas";
import { TODOS_OS_TONS } from "@/lib/dominio/graus";
import { pode } from "@/lib/dominio/permissoes";
import { exigirContexto, obterDb } from "@/lib/servidor";
import { arquivarCulto, mudarOrdem, salvarItem, tirarItem } from "../acoes";
import { FormularioItem } from "../formularios";

export const dynamic = "force-dynamic";

// Duas formas de ver o mesmo culto: leitura (padrão, limpa, para ensaio e palco) e edição
// (?editar=1, para quem monta). Assim os botões não atrapalham quem só quer ler.
export default async function TelaCulto({
  params,
  searchParams,
}: {
  params: Promise<{ igreja: string; id: string }>;
  searchParams: Promise<{ editar?: string }>;
}) {
  const { igreja, id } = await params;
  const ctx = await exigirContexto(igreja);
  const culto = await obterCulto(obterDb(), ctx, id);
  if (!culto) notFound();

  const podeMontar = pode(ctx.papel, "montar_culto");
  const arquivado = Boolean(culto.arquivadoEm);
  if (arquivado && !podeMontar) notFound();
  const montar = !arquivado && podeMontar;
  const ajustar = !arquivado && pode(ctx.papel, "editar_tom_item");
  const editando = (montar || ajustar) && (await searchParams).editar === "1";
  const repertorio = await listarMusicas(obterDb(), ctx);
  const tomOriginal = new Map(repertorio.map((m) => [m.id, m.tomOriginal]));

  const setlist = culto.itens.filter((i) => i.fonte === "setlist");
  const cifras = culto.itens.filter((i) => i.fonte === "cifra");
  const base = `/${ctx.igrejaSlug}/cultos/${culto.id}`;
  const editavel = { montar: editando && montar, ajustar: editando && ajustar, igreja: ctx.igrejaSlug, cultoId: culto.id };

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-6">
      <header className="flex flex-col gap-2">
        <Link href={`/${ctx.igrejaSlug}/cultos`} className="text-sm text-slate-500">
          ← Cultos
        </Link>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{culto.nome}</h1>
            <p className="text-sm text-slate-500">
              {formatarData(culto.data)}
              {culto.ocasiao ? ` · ${culto.ocasiao}` : ""}
            </p>
          </div>
          {(montar || ajustar) && (
            <Link
              href={editando ? base : `${base}?editar=1`}
              className={`flex min-h-10 shrink-0 items-center rounded-lg px-4 text-sm font-medium ${
                editando ? "bg-indigo-600 text-white" : "border border-slate-300 bg-white text-slate-700"
              }`}
            >
              {editando ? "Concluir" : "Editar"}
            </Link>
          )}
        </div>
      </header>

      {arquivado && <p className="rounded-xl bg-amber-50 p-4 text-amber-900">Culto arquivado. O repertório foi preservado.</p>}
      {!arquivado && !editando && culto.itens.length > 0 && (
        <Link href={`${base}/palco`} className="flex min-h-14 items-center justify-center rounded-xl bg-indigo-600 px-4 font-semibold text-white hover:bg-indigo-700">
          Abrir modo palco
        </Link>
      )}

      {culto.observacoes && (
        <p className="whitespace-pre-line rounded-xl bg-amber-50 p-4 text-sm text-amber-900">{culto.observacoes}</p>
      )}

      {(setlist.length > 0 || (cifras.length === 0 && editando)) && (
        <Lista titulo="Ordem do culto" itens={setlist} numerada editavel={editavel} tomOriginal={tomOriginal} />
      )}
      {setlist.length === 0 &&
        cifras.length === 0 &&
        !editando &&
        (montar || ajustar ? (
          <Link
            href={`${base}?editar=1`}
            className="rounded-xl border border-dashed border-indigo-300 p-5 text-center font-medium text-indigo-700"
          >
            + Montar o repertório
          </Link>
        ) : (
          <p className="rounded-xl border border-dashed border-slate-300 p-5 text-sm text-slate-600">
            O repertório deste culto ainda não foi montado.
          </p>
        ))}
      {editando && montar && (
        <section className="flex flex-col gap-2 rounded-xl border border-indigo-200 bg-indigo-50/50 p-4">
          <h2 className="text-sm font-medium text-indigo-900">Adicionar música</h2>
          <FormularioItem
            igreja={ctx.igrejaSlug}
            cultoId={culto.id}
            tons={TODOS_OS_TONS}
            musicas={repertorio.map((m) => ({ id: m.id, titulo: m.titulo, tomOriginal: m.tomOriginal }))}
          />
        </section>
      )}
      {cifras.length > 0 && (
        <Lista
          titulo={setlist.length > 0 ? "Cifras no documento do culto" : "Músicas (cifras do documento)"}
          itens={cifras}
          numerada={setlist.length === 0}
          editavel={{ ...editavel, montar: false, ajustar: false }}
          tomOriginal={tomOriginal}
        />
      )}

      {culto.linkDocumento && (
        <a href={culto.linkDocumento} target="_blank" rel="noreferrer" className="text-sm text-indigo-700 underline">
          Abrir o documento original
        </a>
      )}
      {podeMontar && (arquivado || editando) && (
        <details className="rounded-xl border border-slate-200 bg-white p-4">
          <summary className="cursor-pointer font-medium">{arquivado ? "Restaurar culto" : "Arquivar culto"}</summary>
          <p className="my-3 text-sm text-slate-600">{arquivado
            ? "O culto voltará à lista e ao histórico."
            : "O culto sai da lista e do histórico de músicas. É possível restaurá-lo em Cultos → Arquivados."}</p>
          <form action={arquivarCulto.bind(null, ctx.igrejaSlug, culto.id, !arquivado)}>
            <button className={botao}>{arquivado ? "Confirmar restauração" : "Confirmar arquivamento"}</button>
          </form>
        </details>
      )}
    </main>
  );
}

type Editavel = { montar: boolean; ajustar: boolean; igreja: string; cultoId: string };

const botao =
  "flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-3 text-sm disabled:opacity-30";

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
  const editando = editavel.montar || editavel.ajustar;
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-sm font-medium uppercase tracking-wide text-slate-500">{titulo}</h2>
      {ordenados.length === 0 && <p className="text-sm text-slate-500">Nenhuma música ainda.</p>}
      {ordenados.length > 0 && (
        <ol className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
          {ordenados.map((item, i) => {
            const original = item.musicaId ? (tomOriginal.get(item.musicaId) ?? null) : null;
            const tom = item.tom ?? original;
            const link = item.musicaId
              ? `/${igreja}/musicas/${item.musicaId}${tom ? `?tom=${encodeURIComponent(tom)}` : ""}`
              : null;
            const detalhe = [
              item.cantor,
              !link ? "fora do repertório" : null,
              item.tom && original && item.tom !== original ? `original ${original}` : null,
            ]
              .filter(Boolean)
              .join(" · ");
            const linha = (
              <>
                {numerada && <span className="w-5 shrink-0 text-right text-sm tabular-nums text-slate-400">{i + 1}</span>}
                <span className="min-w-0 flex-1">
                  <span className={`block truncate ${link ? "font-medium" : "text-slate-500"}`}>{item.tituloRegistrado}</span>
                  {detalhe && <span className="block truncate text-sm text-slate-500">{detalhe}</span>}
                </span>
                {link && <SeloTom tom={tom} grande />}
              </>
            );
            return (
              <li key={item.id}>
                {link && !editando ? (
                  <Link href={link} className="flex min-h-16 items-center gap-3 px-4 py-2 hover:bg-slate-50">
                    {linha}
                  </Link>
                ) : (
                  <div className="flex min-h-16 items-center gap-3 px-4 py-2">{linha}</div>
                )}
                {editando && (
                  <div className="flex flex-wrap items-center gap-2 border-t border-dashed border-slate-100 bg-slate-50/60 px-4 py-2">
                    {editavel.ajustar && (
                      <form action={salvarItem.bind(null, igreja, cultoId, item.id)} className="flex flex-wrap items-center gap-2">
                        <select
                          name="tom"
                          defaultValue={item.tom ?? ""}
                          aria-label="Tom"
                          className="min-h-10 rounded-lg border border-slate-300 bg-white px-2"
                        >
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
                          aria-label="Quem canta"
                          className="min-h-10 w-36 rounded-lg border border-slate-300 bg-white px-2"
                        />
                        <input type="hidden" name="observacao" value={item.observacao ?? ""} />
                        <button className={botao}>Salvar</button>
                      </form>
                    )}
                    {editavel.montar && (
                      <span className="ml-auto flex gap-1">
                        <form action={mudarOrdem.bind(null, igreja, cultoId, item.id, "subir")}>
                          <button disabled={i === 0} aria-label="Subir" className={botao}>
                            ↑
                          </button>
                        </form>
                        <form action={mudarOrdem.bind(null, igreja, cultoId, item.id, "descer")}>
                          <button disabled={i === ordenados.length - 1} aria-label="Descer" className={botao}>
                            ↓
                          </button>
                        </form>
                        <form action={tirarItem.bind(null, igreja, cultoId, item.id)}>
                          <button className={`${botao} border-red-200 text-red-700`}>Tirar</button>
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
