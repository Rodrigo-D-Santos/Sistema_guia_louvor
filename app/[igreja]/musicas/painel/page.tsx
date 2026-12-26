import type { Metadata } from "next";
import Link from "next/link";
import { resumoDeUso, usoNoPeriodo } from "@/lib/db/cultos";
import { listarMusicas } from "@/lib/db/musicas";
import { hojeEmBrasilia } from "@/lib/dominio/datas";
import {
  contarPor,
  esquecidas,
  inicioDoPeriodo,
  maisTocadas,
  PERIODOS,
  prontasParaEstrear,
} from "@/lib/dominio/estatisticas";
import { ROTULO_SITUACAO, SITUACOES } from "@/lib/dominio/musica";
import { pode } from "@/lib/dominio/permissoes";
import { completarVideos } from "./acoes";
import { exigirContexto, obterDb } from "@/lib/servidor";

export const metadata: Metadata = { title: "Sugestões e números" };
export const dynamic = "force-dynamic";

const dataCurta = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(2, 4)}`;

// Sugestões para escolher o repertório e números do ministério (RF-26, RF-51).
export default async function Painel({
  params,
  searchParams,
}: {
  params: Promise<{ igreja: string }>;
  searchParams: Promise<{ periodo?: string; videos?: string; pular?: string }>;
}) {
  const { igreja } = await params;
  const ctx = await exigirContexto(igreja);
  const hoje = hojeEmBrasilia();
  const sp = await searchParams;
  const periodo = inicioDoPeriodo(sp.periodo, hoje);
  const db = obterDb();
  const [musicas, uso, noPeriodo] = await Promise.all([
    listarMusicas(db, ctx),
    resumoDeUso(db, ctx),
    usoNoPeriodo(db, ctx, periodo.desde, hoje),
  ]);
  const base = `/${ctx.igrejaSlug}/musicas`;
  const top = maisTocadas(musicas, noPeriodo, 10);
  const voltar = esquecidas(musicas, uso, hoje);
  const estrear = prontasParaEstrear(musicas, uso);
  const situacoes = contarPor(musicas, (m) => m.situacao, SITUACOES);
  const climas = contarPor(musicas, (m) => (m.clima === "animada" || m.clima === "lenta" ? m.clima : "sem"), ["animada", "lenta", "sem"] as const);
  const tocadasNoPeriodo = noPeriodo.size;
  const maior = top[0]?.vezes ?? 1;
  const podeCompletar = pode(ctx.papel, "editar_repertorio");
  const semVideo = musicas.filter((m) => !m.linkVideo).length;
  const pularVideos = Math.min(Math.max(0, Number(sp.pular) || 0), semVideo);
  const resultadoVideos =
    sp.videos === "sem-chave"
      ? "A busca de vídeos não está configurada neste servidor."
      : sp.videos !== undefined
        ? `${Number(sp.videos) || 0} ${Number(sp.videos) === 1 ? "vídeo colocado" : "vídeos colocados"}.`
        : null;

  const Item = ({ id, titulo, artista, extra }: { id: string; titulo: string; artista: string | null; extra: string }) => (
    <li>
      <Link href={`${base}/${id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50">
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{titulo || "Sem título"}</span>
          {artista && <span className="block truncate text-sm text-slate-500">{artista}</span>}
        </span>
        <span className="shrink-0 text-sm text-slate-500">{extra}</span>
      </Link>
    </li>
  );

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-6">
      <div className="flex flex-col gap-1">
        <Link href={base} className="text-sm text-indigo-700">← Músicas</Link>
        <h1 className="text-2xl font-semibold tracking-tight">Sugestões e números</h1>
      </div>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-medium uppercase tracking-wide text-slate-500">Boas para voltar</h2>
        <p className="text-sm text-slate-500">Já foram tocadas várias vezes, mas não aparecem há mais de 3 meses.</p>
        {voltar.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-500">Nenhuma por enquanto.</p>
        ) : (
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
            {voltar.map((v) => (
              <Item key={v.musica.id} id={v.musica.id} titulo={v.musica.titulo} artista={v.musica.artista} extra={`${v.vezes}× · última ${dataCurta(v.ultima)}`} />
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-medium uppercase tracking-wide text-slate-500">Prontas para estrear</h2>
        <p className="text-sm text-slate-500">Já tiradas e ainda não tocadas em nenhum culto.</p>
        {estrear.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-500">Nenhuma por enquanto.</p>
        ) : (
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
            {estrear.map((m) => (
              <Item key={m.id} id={m.id} titulo={m.titulo} artista={m.artista} extra={ROTULO_SITUACAO[m.situacao]} />
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-medium uppercase tracking-wide text-slate-500">Mais tocadas</h2>
          <nav aria-label="Período" className="flex gap-1 text-sm">
            {PERIODOS.map((p) => (
              <Link
                key={p.valor}
                href={`${base}/painel?periodo=${p.valor}`}
                className={`rounded-full border px-3 py-1 ${periodo.valor === p.valor ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-300 bg-white"}`}
              >
                {p.rotulo}
              </Link>
            ))}
          </nav>
        </div>
        <p className="text-sm text-slate-500">{tocadasNoPeriodo} músicas diferentes tocadas no período.</p>
        {top.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-500">Nenhum culto no período.</p>
        ) : (
          <ol className="flex flex-col gap-1.5 rounded-xl border border-slate-200 bg-white p-3">
            {top.map(({ musica, vezes }) => (
              <li key={musica.id}>
                <Link href={`${base}/${musica.id}`} className="flex items-center gap-3 text-sm">
                  <span className="w-40 shrink-0 truncate sm:w-56">{musica.titulo}</span>
                  <span className="h-3 rounded-full bg-indigo-500" style={{ width: `${Math.max(6, (vezes / maior) * 100)}%`, maxWidth: "calc(100% - 13rem)" }} />
                  <span className="shrink-0 tabular-nums text-slate-600">{vezes}×</span>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </section>

      {podeCompletar && (
        <section id="videos" className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-medium uppercase tracking-wide text-slate-500">Vídeos para ouvir</h2>
          <p className="text-sm text-slate-600">
            {semVideo === 0
              ? "Todas as músicas já têm vídeo."
              : `${semVideo} ${semVideo === 1 ? "música ainda não tem" : "músicas ainda não têm"} vídeo do YouTube. Cada toque procura até 20; o vídeo achado pode ser trocado em Editar.`}
          </p>
          {resultadoVideos && <p role="status" className="text-sm text-emerald-700">{resultadoVideos}</p>}
          {semVideo > 0 && (
            <form action={completarVideos.bind(null, ctx.igrejaSlug)}>
              <input type="hidden" name="pular" value={pularVideos} />
              <button className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
                Procurar vídeos
              </button>
            </form>
          )}
        </section>
      )}

      <section className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <h2 className="mb-2 text-sm font-medium uppercase tracking-wide text-slate-500">Repertório por situação</h2>
          <ul className="flex flex-col gap-1 text-sm">
            {situacoes.map((s) => (
              <li key={s.chave} className="flex justify-between">
                <Link href={`${base}?situacao=${s.chave}`} className="text-indigo-700">{ROTULO_SITUACAO[s.chave]}</Link>
                <span className="tabular-nums">{s.total}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <h2 className="mb-2 text-sm font-medium uppercase tracking-wide text-slate-500">Por estilo</h2>
          <ul className="flex flex-col gap-1 text-sm">
            {climas.map((c) => (
              <li key={c.chave} className="flex justify-between">
                <span>{c.chave === "animada" ? "Animadas" : c.chave === "lenta" ? "Lentas" : "Sem estilo marcado"}</span>
                <span className="tabular-nums">{c.total}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-slate-500">{musicas.length} músicas no repertório · {uso.size} já tocadas</p>
        </div>
      </section>
    </main>
  );
}
