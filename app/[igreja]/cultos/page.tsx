import Link from "next/link";
import { itensPrincipais, listarCultos, type CultoComItens } from "@/lib/db/cultos";
import { formatarData, hojeEmBrasilia, partesData, proximoDomingo } from "@/lib/dominio/datas";
import { pode } from "@/lib/dominio/permissoes";
import { exigirContexto, obterDb } from "@/lib/servidor";
import { FormularioCulto } from "./formularios";

export const dynamic = "force-dynamic";

export default async function Cultos({ params, searchParams }: {
  params: Promise<{ igreja: string }>;
  searchParams: Promise<{ arquivados?: string }>;
}) {
  const { igreja } = await params;
  const ctx = await exigirContexto(igreja);
  const podeMontar = pode(ctx.papel, "montar_culto");
  const verArquivo = podeMontar && (await searchParams).arquivados === "1";
  const lista = await listarCultos(obterDb(), ctx, verArquivo);
  const hoje = hojeEmBrasilia();
  // Próximos em ordem crescente (o mais perto primeiro); anteriores do mais recente ao mais antigo.
  const proximos = lista.filter((c) => c.data >= hoje).reverse();
  const anteriores = lista.filter((c) => c.data < hoje);
  const base = `/${ctx.igrejaSlug}/cultos`;

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">{verArquivo ? "Cultos arquivados" : "Cultos"}</h1>
        {podeMontar && <Link href={verArquivo ? base : `${base}?arquivados=1`} className="shrink-0 text-sm text-indigo-700 underline">
          {verArquivo ? "Voltar aos cultos" : "Arquivados"}
        </Link>}
      </div>

      {verArquivo ? (
        lista.length === 0 ? <p>Nenhum culto arquivado.</p> : (
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
            {lista.map((culto) => <li key={culto.id}><LinhaCulto culto={culto} href={`${base}/${culto.id}`} /></li>)}
          </ul>
        )
      ) : <>
      {proximos.length > 0 ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-medium uppercase tracking-wide text-slate-500">Próximos</h2>
          {proximos.map((c, i) => (
            <CartaoCulto key={c.id} culto={c} href={`${base}/${c.id}`} destaque={i === 0} />
          ))}
        </section>
      ) : (
        <p className="rounded-xl border border-dashed border-slate-300 p-5 text-sm text-slate-600">
          Nenhum culto marcado daqui para frente.
          {pode(ctx.papel, "montar_culto") ? " Crie o próximo logo abaixo." : " Quem monta o repertório ainda não criou o próximo."}
        </p>
      )}

      {pode(ctx.papel, "montar_culto") && (
        <details className="group rounded-xl border border-slate-200 bg-white" open={proximos.length === 0}>
          <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-4 font-medium text-indigo-700">
            <span className="text-xl leading-none transition group-open:rotate-45">+</span> Novo culto
          </summary>
          <div className="border-t border-slate-100 p-4">
            <FormularioCulto igreja={ctx.igrejaSlug} dataSugerida={proximoDomingo()} />
          </div>
        </details>
      )}

      {anteriores.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-medium uppercase tracking-wide text-slate-500">Anteriores · {anteriores.length}</h2>
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
            {anteriores.map((c) => (
              <li key={c.id}>
                <LinhaCulto culto={c} href={`${base}/${c.id}`} />
              </li>
            ))}
          </ul>
        </section>
      )}
      </>}
    </main>
  );
}

function Calendario({ data, escuro = false }: { data: string; escuro?: boolean }) {
  const p = partesData(data);
  return (
    <div
      className={`flex w-12 shrink-0 flex-col items-center rounded-lg py-1 leading-none ${
        escuro ? "bg-white/15 text-white" : "bg-slate-100 text-slate-700"
      }`}
    >
      <span className="text-[10px] uppercase">{p.semana}</span>
      <span className="text-xl font-semibold tabular-nums">{p.dia}</span>
      <span className="text-[10px] uppercase">{p.mes}</span>
    </div>
  );
}

function CartaoCulto({ culto, href, destaque }: { culto: CultoComItens; href: string; destaque: boolean }) {
  const itens = itensPrincipais(culto.itens);
  return (
    <Link
      href={href}
      className={`flex gap-4 rounded-xl p-4 transition ${
        destaque ? "bg-slate-900 text-white shadow-lg hover:bg-slate-800" : "border border-slate-200 bg-white hover:border-slate-400"
      }`}
    >
      <Calendario data={culto.data} escuro={destaque} />
      <div className="flex min-w-0 flex-col gap-1">
        <p className="font-semibold">{culto.nome}</p>
        <p className={`text-sm ${destaque ? "text-slate-300" : "text-slate-500"}`}>
          {formatarData(culto.data)}
          {culto.ocasiao ? ` · ${culto.ocasiao}` : ""}
        </p>
        <p className={`text-sm ${destaque ? "text-slate-200" : "text-slate-600"}`}>
          {itens.length === 0
            ? "Repertório ainda vazio"
            : `${itens.length} ${itens.length === 1 ? "música" : "músicas"}: ${itens.map((i) => i.tituloRegistrado).join(" · ")}`}
        </p>
      </div>
    </Link>
  );
}

function LinhaCulto({ culto, href }: { culto: CultoComItens; href: string }) {
  const itens = itensPrincipais(culto.itens);
  return (
    <Link href={href} className="flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-slate-50">
      <Calendario data={culto.data} />
      <div className="min-w-0">
        <p className="truncate font-medium">{culto.nome}</p>
        <p className="truncate text-sm text-slate-500">
          {itens.length === 0 ? "Sem músicas registradas" : itens.map((i) => i.tituloRegistrado).join(" · ")}
        </p>
      </div>
    </Link>
  );
}
