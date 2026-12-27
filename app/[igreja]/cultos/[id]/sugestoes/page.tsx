import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LinhaSugestao, pilula } from "@/app/_ui/linha-sugestao";
import { SeloTom } from "@/app/_ui/tom";
import { listarEmAlta } from "@/lib/catalogo/deezer";
import { historicoParaSugestoes, itensPrincipais, obterCulto, podeMontarRepertorio } from "@/lib/db/cultos";
import { listarMusicas } from "@/lib/db/musicas";
import { linksDeBusca } from "@/lib/dominio/busca";
import { lerTema, ROTULO_TEMA, TEMAS, type Tema } from "@/lib/dominio/classificacao";
import { formatarData } from "@/lib/dominio/datas";
import { sugerir } from "@/lib/dominio/sugestoes";
import { exigirContexto, obterDb } from "@/lib/servidor";
import { adicionarDoRepertorio, adicionarNovaAoCulto } from "../../acoes";
import { BotaoAdicionar } from "../../formularios";

export const metadata: Metadata = { title: "Sugestões para o culto" };
export const dynamic = "force-dynamic";

// Ajuda o líder a escolher: 8 opções do que a igreja já toca, 2 novas, e o caminho para explorar.
export default async function Sugestoes({
  params,
  searchParams,
}: {
  params: Promise<{ igreja: string; id: string }>;
  searchParams: Promise<{ tema?: string; lote?: string }>;
}) {
  const { igreja, id } = await params;
  const ctx = await exigirContexto(igreja);
  const db = obterDb();
  const culto = await obterCulto(db, ctx, id);
  if (!culto || culto.arquivadoEm) notFound();
  const sp = await searchParams;
  const tema = lerTema(sp.tema);
  const lote = Math.min(Math.max(0, Math.trunc(Number(sp.lote)) || 0), 100);
  const podeAdicionar = !culto.encerradoEm && (await podeMontarRepertorio(db, ctx, culto.id));

  const [musicas, historico, emAlta] = await Promise.all([
    listarMusicas(db, ctx),
    historicoParaSugestoes(db, ctx),
    listarEmAlta().catch(() => []), // sem a lista, as sugestões continuam
  ]);
  const { tipo, sugestoes, novas, lotes } = sugerir(musicas, historico, { culto, tema, lote, emAlta });

  const base = `/${ctx.igrejaSlug}/cultos/${culto.id}`;
  const url = (t: Tema | undefined, l = 0) => {
    const q = new URLSearchParams();
    if (t) q.set("tema", t);
    if (l > 0) q.set("lote", String(l));
    return `${base}/sugestoes${q.size > 0 ? `?${q}` : ""}`;
  };
  const escolhidas = itensPrincipais(culto.itens);

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-6">
      <header className="flex flex-col gap-1">
        <Link href={base} className="text-sm text-slate-500">← {culto.nome}</Link>
        <h1 className="text-2xl font-semibold tracking-tight">Sugestões para o culto</h1>
        <p className="text-sm text-slate-500">
          {formatarData(culto.data)}
          {tipo ? ` · ${tipo.rotulo}${tipo.deduzido ? " (pelo costume desta semana do mês)" : ""}` : ""}
        </p>
      </header>

      <section className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-4">
        <h2 className="text-sm font-medium">
          {escolhidas.length === 0
            ? "Nenhuma música escolhida ainda"
            : `${escolhidas.length} ${escolhidas.length === 1 ? "música escolhida" : "músicas escolhidas"}`}
        </h2>
        {escolhidas.length > 0 && (
          <>
            <p className="text-sm text-slate-600">{escolhidas.map((i) => i.tituloRegistrado).join(" · ")}</p>
            <Link href={`${base}?editar=1`} className="text-sm text-indigo-700 underline">Ajustar ordem, tom e quem canta</Link>
          </>
        )}
      </section>

      <nav aria-label="Tema do culto" className="flex flex-col gap-2">
        <span className="text-sm text-slate-600">O culto tem um tema? As sugestões mudam com ele.</span>
        <span className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {TEMAS.map((t) => (
            <Link key={t} href={url(tema === t ? undefined : t)} aria-current={tema === t ? "true" : undefined} className={pilula(tema === t)}>
              {ROTULO_TEMA[t]}
            </Link>
          ))}
        </span>
      </nav>

      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-medium uppercase tracking-wide text-slate-500">A igreja já canta</h2>
          {lotes > 1 && (
            <Link href={url(tema, (lote + 1) % lotes)} className="flex min-h-10 items-center text-sm font-medium text-indigo-700">
              Ver outras opções
            </Link>
          )}
        </div>
        {sugestoes.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-600">
            Ainda não há cultos anteriores com músicas. As sugestões aparecem aqui conforme o histórico cresce.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
            {sugestoes.map((s) => (
              <LinhaSugestao
                key={s.musica.id}
                titulo={s.musica.titulo}
                artista={s.musica.artista}
                href={`/${ctx.igrejaSlug}/musicas/${s.musica.id}`}
                ritmo={s.ritmo}
                temas={s.temas}
                detalhe={s.motivos.join(" · ")}
              >
                <SeloTom tom={s.musica.tomOriginal} />
                {podeAdicionar && <BotaoAdicionar acao={adicionarDoRepertorio.bind(null, ctx.igrejaSlug, culto.id, s.musica.id)} />}
              </LinhaSugestao>
            ))}
          </ul>
        )}
      </section>

      {novas.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-medium uppercase tracking-wide text-slate-500">Para estrear</h2>
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-amber-200 bg-white">
            {novas.map((n) =>
              n.origem === "repertorio" ? (
                <LinhaSugestao
                  key={n.musica.id}
                  titulo={n.musica.titulo}
                  artista={n.musica.artista}
                  href={`/${ctx.igrejaSlug}/musicas/${n.musica.id}`}
                  ritmo={n.ritmo}
                  temas={n.temas}
                  detalhe={n.motivos.join(" · ")}
                >
                  {podeAdicionar && <BotaoAdicionar acao={adicionarDoRepertorio.bind(null, ctx.igrejaSlug, culto.id, n.musica.id)} />}
                </LinhaSugestao>
              ) : (
                <LinhaSugestao
                  key={`${n.musica.titulo}:${n.musica.artista}`}
                  titulo={n.musica.titulo}
                  artista={n.musica.artista}
                  ouvir={linksDeBusca(n.musica.titulo, n.musica.artista).youtube}
                  ritmo={n.ritmo}
                  temas={n.temas}
                  detalhe={n.motivos.join(" · ")}
                >
                  {podeAdicionar && <BotaoAdicionar acao={adicionarNovaAoCulto.bind(null, ctx.igrejaSlug, culto.id, n.musica.titulo, n.musica.artista)} />}
                </LinhaSugestao>
              ),
            )}
          </ul>
        </section>
      )}

      <Link
        href={`/${ctx.igrejaSlug}/musicas/explorar?culto=${culto.id}${tema ? `&tema=${encodeURIComponent(tema)}` : ""}`}
        className="flex min-h-12 items-center justify-between rounded-xl border border-indigo-200 bg-indigo-50 px-4 font-medium text-indigo-900"
      >
        Explorar mais por ritmo e tema
        <span aria-hidden>→</span>
      </Link>
    </main>
  );
}
