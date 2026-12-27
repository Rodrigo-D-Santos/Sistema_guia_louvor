import Link from "next/link";
import { convitesPendentes } from "@/lib/db/convites";
import { ausencias, minhaPessoa, proximasEscalas } from "@/lib/db/escalas";
import { listarPessoas } from "@/lib/db/pessoas";
import { LigarAvisos } from "@/app/_ui/avisos";
import { hojeEmBrasilia, partesData } from "@/lib/dominio/datas";
import { ROTULO_PAPEL } from "@/lib/dominio/convite";
import { indisponiveisEm, mesDaEscala, quemServe, rotuloFuncao } from "@/lib/dominio/escala";
import { domingosSemCulto } from "@/lib/dominio/lembrete";
import { pode } from "@/lib/dominio/permissoes";
import { chavesAvisos, exigirContexto, obterDb, urlPublica } from "@/lib/servidor";
import { apagarAusencia, cadastrarNaEquipe, desfazerConvite, gerarConvite, marcarAusencia } from "./acoes";
import { FormAusencia } from "./ausencia";
import { ChipsFuncoes, FuncoesDaPessoa, Resposta, ResumoEscala, Situacao } from "./componentes";
import { Convidar } from "./convidar";
import { DomingosDoMes, SituacaoRepertorio } from "./repertorio";

export const dynamic = "force-dynamic";

// Aba Escalas: primeiro o que importa para cada um (os dias em que está escalado),
// depois a visão do mês inteiro (cultos e quem serve), o que eu faço e, para o líder, a equipe.
export default async function TelaEscalas({
  params,
  searchParams,
}: {
  params: Promise<{ igreja: string }>;
  searchParams: Promise<{ mes?: string; salvo?: string }>;
}) {
  const { igreja } = await params;
  const { mes: mesPedido, salvo } = await searchParams;
  const ctx = await exigirContexto(igreja);
  const db = obterDb();
  const montar = pode(ctx.papel, "montar_escala");
  const administrar = pode(ctx.papel, "administrar");
  const hoje = hojeEmBrasilia();
  const mes = mesDaEscala(mesPedido, hoje);
  const [eu, proximas, doMes, equipe, pendentes, ausentesNoMes] = await Promise.all([
    minhaPessoa(db, ctx),
    proximasEscalas(db, ctx, hoje, 30),
    proximasEscalas(db, ctx, mes.desde, 40, mes.ate),
    montar ? listarPessoas(db, ctx) : Promise.resolve([]),
    administrar ? convitesPendentes(db, ctx) : Promise.resolve([]),
    montar ? ausencias(db, ctx, mes.desde, mes.ate) : Promise.resolve([]),
  ]);
  const minhasAusencias = eu ? await ausencias(db, ctx, hoje, "9999-12-31", eu.id) : [];
  const diaMes = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
  const periodo = (a: { inicio: string; fim: string }) => (a.inicio === a.fim ? diaMes(a.inicio) : `${diaMes(a.inicio)} a ${diaMes(a.fim)}`);
  const minhas = proximas.flatMap((c) => c.escala.filter((i) => i.minha).map((i) => ({ culto: c, item: i })));
  const servem = quemServe(doMes);
  const domingos = pode(ctx.papel, "montar_culto") ? domingosSemCulto(mes.mes, hoje, doMes.map((c) => c.data)) : [];
  const chaves = chavesAvisos();
  const cultos = `/${ctx.igrejaSlug}/cultos`;
  const base = `/${ctx.igrejaSlug}/escalas`;

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-6">
      <h1 className="text-2xl font-semibold tracking-tight">Escalas</h1>

      {salvo && (
        <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
          ✓ Funções de {salvo} salvas.
        </p>
      )}

      {eu && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-medium uppercase tracking-wide text-slate-500">Minhas escalas</h2>
          {minhas.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-500">Você não está escalado nos próximos cultos.</p>
          ) : (
            <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-indigo-200 bg-white shadow-sm">
              {minhas.map(({ culto, item }) => {
                const d = partesData(culto.data);
                return (
                  <li key={item.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                    <Link href={`${cultos}/${culto.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                      <span className="flex w-12 shrink-0 flex-col items-center rounded-xl bg-indigo-50 py-1 text-indigo-800">
                        <span className="text-[10px] uppercase">{d.semana}</span>
                        <span className="text-lg font-semibold leading-none">{d.dia}</span>
                        <span className="text-[10px] uppercase">{d.mes}</span>
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{rotuloFuncao(item.funcao)}</span>
                        <span className="block truncate text-sm text-slate-500">{culto.nome}</span>
                      </span>
                    </Link>
                    <Situacao status={item.status} />
                    <Resposta igreja={ctx.igrejaSlug} item={item} />
                  </li>
                );
              })}
            </ul>
          )}
          {chaves && <LigarAvisos chavePublica={chaves.publica} />}
        </section>
      )}

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-medium uppercase tracking-wide text-slate-500">Escala do mês</h2>
          <nav className="flex items-center gap-1" aria-label="Mudar o mês">
            <Link href={`${base}?mes=${mes.anterior}`} aria-label="Mês anterior" className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-300 bg-white">‹</Link>
            <span className="min-w-36 text-center text-sm font-medium first-letter:uppercase">{mes.rotulo}</span>
            <Link href={`${base}?mes=${mes.proximo}`} aria-label="Próximo mês" className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-300 bg-white">›</Link>
          </nav>
        </div>
        {doMes.length === 0 && <p className="text-sm text-slate-500">Nenhum culto neste mês.</p>}
        {doMes.map((c) => {
          const d = partesData(c.data);
          const passou = c.data < hoje;
          return (
            <article key={c.id} className={`flex gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm ${passou ? "opacity-60" : ""}`}>
              <span className="flex w-12 shrink-0 flex-col items-center self-start rounded-xl bg-slate-100 py-1 text-slate-700">
                <span className="text-[10px] uppercase">{d.semana}</span>
                <span className="text-lg font-semibold leading-none">{d.dia}</span>
                <span className="text-[10px] uppercase">{d.mes}</span>
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <Link href={`${cultos}/${c.id}`} className="min-w-0">
                    <span className="block truncate font-medium">{c.nome}</span>
                    {c.ocasiao && <span className="block text-sm text-slate-500">{c.ocasiao}</span>}
                  </Link>
                  {montar && !passou && (
                    <Link href={`${cultos}/${c.id}?editar=1#escala`} className="shrink-0 rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-indigo-700">
                      {c.escala.length ? "Editar" : "Montar"}
                    </Link>
                  )}
                </div>
                <ResumoEscala escala={c.escala} />
                {!passou && !c.encerrado && (
                  <SituacaoRepertorio culto={c} hoje={hoje} igreja={ctx.igrejaSlug} endereco={urlPublica()} equipe={equipe} montar={montar} />
                )}
                {montar && !passou && (() => {
                  const fora = indisponiveisEm(ausentesNoMes, c.data);
                  const nomes = [...new Set(ausentesNoMes.filter((a) => fora.has(a.pessoaId)).map((a) => a.nome))];
                  return nomes.length > 0 ? <p className="text-xs text-amber-700">Não podem: {nomes.join(", ")}</p> : null;
                })()}
              </div>
            </article>
          );
        })}
        {domingos.length > 0 && <DomingosDoMes igreja={ctx.igrejaSlug} domingos={domingos} mes={mes.rotulo} aberto={doMes.length === 0} />}
        {servem.length > 0 && (
          <details className="rounded-xl border border-slate-200 bg-white p-3">
            <summary className="cursor-pointer font-medium">Quem serve em {mes.rotulo} ({servem.length})</summary>
            <ul className="mt-2 flex flex-col gap-1 text-sm">
              {servem.map((p) => (
                <li key={p.pessoaId} className="flex flex-wrap gap-x-2">
                  <span className="font-medium">{p.nome}</span>
                  <span className="text-slate-500">
                    {p.vezes.map((v) => `${v.data.slice(8, 10)}/${v.data.slice(5, 7)} ${rotuloFuncao(v.funcao)}`).join(" · ")}
                  </span>
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>

      {eu && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-medium uppercase tracking-wide text-slate-500">O que eu faço na equipe</h2>
          <FuncoesDaPessoa igreja={ctx.igrejaSlug} pessoa={eu} />
        </section>
      )}

      {eu && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-medium uppercase tracking-wide text-slate-500">Dias em que não posso</h2>
          {minhasAusencias.length > 0 && (
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white text-sm">
              {minhasAusencias.map((a) => (
                <li key={a.id} className="flex items-center gap-2 px-3 py-2">
                  <span className="min-w-0 flex-1">
                    <span className="font-medium">{periodo(a)}</span>
                    {a.motivo && <span className="text-slate-500"> · {a.motivo}</span>}
                  </span>
                  <form action={apagarAusencia.bind(null, ctx.igrejaSlug, a.id)}>
                    <button className="min-h-9 rounded-lg border border-slate-300 px-3 text-slate-600">Tirar</button>
                  </form>
                </li>
              ))}
            </ul>
          )}
          <details open={minhasAusencias.length === 0} className="rounded-xl border border-slate-200 bg-white p-3">
            <summary className="cursor-pointer text-sm font-medium text-indigo-800">+ Marcar dias em que não posso servir</summary>
            <div className="mt-3">
              <FormAusencia acao={marcarAusencia.bind(null, ctx.igrejaSlug, eu.id)} hoje={hoje} />
            </div>
          </details>
        </section>
      )}

      {montar && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-medium uppercase tracking-wide text-slate-500">Equipe ({equipe.length})</h2>
          {equipe.map((p) => (
            <FuncoesDaPessoa key={p.id} igreja={ctx.igrejaSlug} pessoa={p} titulo={p.usuarioId ? p.nome : `${p.nome} · sem acesso ao app`} />
          ))}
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

      {administrar && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-medium uppercase tracking-wide text-slate-500">Convidar para o app</h2>
          <div className="rounded-xl border border-slate-200 bg-white p-3">
            <Convidar
              acao={gerarConvite.bind(null, ctx.igrejaSlug)}
              semAcesso={equipe.filter((p) => !p.usuarioId)}
              igrejaNome={ctx.igrejaNome}
            />
          </div>
          {pendentes.length > 0 && (
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white text-sm">
              {pendentes.map((c) => (
                <li key={c.id} className="flex items-center gap-2 px-3 py-2">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{c.pessoaNome ?? "Pessoa nova"} · {ROTULO_PAPEL[c.papel]}</span>
                    <span className="block text-xs text-slate-500">aguardando · vence em {c.expiraEm.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}</span>
                  </span>
                  <form action={desfazerConvite.bind(null, ctx.igrejaSlug, c.id)}>
                    <button className="min-h-9 rounded-lg border border-red-200 px-3 text-red-700">Cancelar</button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </main>
  );
}
