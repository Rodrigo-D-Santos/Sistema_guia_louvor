import Link from "next/link";
import { minhaPessoa, proximasEscalas } from "@/lib/db/escalas";
import { listarPessoas } from "@/lib/db/pessoas";
import { formatarData, hojeEmBrasilia } from "@/lib/dominio/datas";
import { pode } from "@/lib/dominio/permissoes";
import { exigirContexto, obterDb } from "@/lib/servidor";
import { cadastrarNaEquipe } from "./acoes";
import { ChipsFuncoes, FormFuncoes, Resposta, ResumoEscala, Situacao } from "./componentes";

export const dynamic = "force-dynamic";

// Visão geral: minhas escalas (para responder), próximos cultos com a escala de cada um,
// o que eu faço na equipe e, para quem monta a escala, as funções de toda a equipe.
export default async function TelaEscalas({ params }: { params: Promise<{ igreja: string }> }) {
  const { igreja } = await params;
  const ctx = await exigirContexto(igreja);
  const db = obterDb();
  const montar = pode(ctx.papel, "montar_escala");
  const [eu, proximas, equipe] = await Promise.all([
    minhaPessoa(db, ctx),
    proximasEscalas(db, ctx, hojeEmBrasilia()),
    montar ? listarPessoas(db, ctx) : Promise.resolve([]),
  ]);
  const minhas = proximas.flatMap((c) => c.escala.filter((i) => i.minha).map((i) => ({ culto: c, item: i })));
  const cultos = `/${ctx.igrejaSlug}/cultos`;

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-6">
      <h1 className="text-2xl font-semibold tracking-tight">Escalas</h1>

      {eu && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-medium uppercase tracking-wide text-slate-500">Minhas escalas</h2>
          {minhas.length === 0 ? (
            <p className="text-sm text-slate-500">Você não está escalado nos próximos cultos.</p>
          ) : (
            <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-indigo-200 bg-white shadow-sm">
              {minhas.map(({ culto, item }) => (
                <li key={item.id} className="flex flex-wrap items-center gap-2 px-4 py-3">
                  <Link href={`${cultos}/${culto.id}`} className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{item.funcao} · {culto.nome}</span>
                    <span className="block text-sm text-slate-500">{formatarData(culto.data)}</span>
                  </Link>
                  <Situacao status={item.status} />
                  <Resposta igreja={ctx.igrejaSlug} item={item} />
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-medium uppercase tracking-wide text-slate-500">Próximos cultos</h2>
        {proximas.length === 0 && <p className="text-sm text-slate-500">Nenhum culto marcado daqui para frente.</p>}
        {proximas.map((c) => (
          <article key={c.id} className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <Link href={`${cultos}/${c.id}`} className="min-w-0">
                <span className="block truncate font-medium">{c.nome}</span>
                <span className="block text-sm text-slate-500">{formatarData(c.data)}{c.ocasiao ? ` · ${c.ocasiao}` : ""}</span>
              </Link>
              {montar && (
                <Link href={`${cultos}/${c.id}?editar=1#escala`} className="shrink-0 rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-indigo-700">
                  {c.escala.length ? "Editar escala" : "Montar escala"}
                </Link>
              )}
            </div>
            <ResumoEscala escala={c.escala} />
          </article>
        ))}
      </section>

      {eu && (
        <section className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-4">
          <h2 className="font-medium">O que eu faço na equipe</h2>
          <p className="text-sm text-slate-500">Marque tudo o que você faz. Isso ajuda quem monta a escala.</p>
          <FormFuncoes igreja={ctx.igrejaSlug} pessoa={eu} />
        </section>
      )}

      {montar && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-medium uppercase tracking-wide text-slate-500">Equipe ({equipe.length})</h2>
          <ul className="flex flex-col gap-2">
            {equipe.map((p) => (
              <li key={p.id}>
                <details className="rounded-xl border border-slate-200 bg-white p-3">
                  <summary className="flex cursor-pointer flex-wrap items-baseline gap-x-2">
                    <span className="font-medium">{p.nome}</span>
                    <span className="text-sm text-slate-500">{p.funcoes.length ? p.funcoes.join(", ") : "sem função marcada"}</span>
                    {!p.usuarioId && <span className="text-xs text-slate-400">· sem acesso ao app</span>}
                  </summary>
                  <div className="mt-3"><FormFuncoes igreja={ctx.igrejaSlug} pessoa={p} /></div>
                </details>
              </li>
            ))}
          </ul>
          <details className="rounded-xl border border-dashed border-indigo-300 bg-white p-3">
            <summary className="cursor-pointer font-medium text-indigo-800">+ Cadastrar pessoa sem acesso ao app</summary>
            <p className="my-2 text-xs text-slate-500">Quem tem acesso à igreja já aparece na equipe automaticamente.</p>
            <form action={cadastrarNaEquipe.bind(null, ctx.igrejaSlug)} className="flex flex-col gap-3">
              <input name="nome" required maxLength={120} placeholder="Nome" aria-label="Nome" className="min-h-10 rounded-lg border border-slate-300 px-3" />
              <ChipsFuncoes />
              <button className="flex min-h-10 items-center justify-center self-start rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white">Cadastrar</button>
            </form>
          </details>
        </section>
      )}
    </main>
  );
}
