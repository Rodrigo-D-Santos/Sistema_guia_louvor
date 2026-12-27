import Link from "next/link";
import { resumoDeUso } from "@/lib/db/cultos";
import { listarMusicas } from "@/lib/db/musicas";
import { formatarData } from "@/lib/dominio/datas";
import { pode } from "@/lib/dominio/permissoes";
import { exigirContexto, obterDb } from "@/lib/servidor";
import { SeloTom } from "@/app/_ui/tom";
import { SeloSituacao } from "@/app/_ui/situacao";
import { ROTULO_SITUACAO, SITUACOES, type Situacao } from "@/lib/dominio/musica";
import { FormularioMusica } from "./formulario";
import { comClassificacao } from "@/lib/dominio/classificacao";
import { temasDoRepertorio } from "@/lib/dominio/ciclo-culto";
import { lerFiltroUso, type FiltroUso } from "@/lib/dominio/busca";

export const dynamic = "force-dynamic";

// Compara sem acento e sem maiúsculas ("pra onde" acha "Pra Onde Iremos Nós").
const normalizar = (t: string) =>
  t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export default async function Musicas({
  params,
  searchParams,
}: {
  params: Promise<{ igreja: string }>;
  searchParams: Promise<{ q?: string; situacao?: string; tema?: string; clima?: string; uso?: string }>;
}) {
  const { igreja } = await params;
  const filtros = await searchParams;
  const busca = filtros.q?.trim() ?? "";
  const situacao = SITUACOES.find((st) => st === filtros.situacao) as Situacao | undefined;
  const ctx = await exigirContexto(igreja);
  const [fichas, uso] = await Promise.all([listarMusicas(obterDb(), ctx), resumoDeUso(obterDb(), ctx)]);
  // Ritmo e temas vêm preenchidos sozinhos; o que a equipe marcou na ficha prevalece.
  const todas = fichas.map(comClassificacao);
  const temas = temasDoRepertorio(todas);
  const tema = temas.some((t) => t.tema === filtros.tema) ? filtros.tema : undefined;
  const clima = filtros.clima === "animada" || filtros.clima === "lenta" ? filtros.clima : undefined;
  const escopo = lerFiltroUso(filtros.uso);
  const termo = normalizar(busca);
  // Busca por nome, artista ou tema; filtros por situação, tema, clima e se já foi tocada (RF-24).
  const lista = todas.filter(
    (m) =>
      (!termo || normalizar(`${m.titulo} ${m.artista ?? ""} ${m.temas.join(" ")}`).includes(termo)) &&
      (!situacao || m.situacao === situacao) &&
      (!tema || m.temas.includes(tema)) &&
      (!clima || m.clima === clima) &&
      (escopo === "todas" || (escopo === "tocadas") === uso.has(m.id)),
  );
  const contagem = new Map(SITUACOES.map((st) => [st, todas.filter((m) => m.situacao === st).length]));
  const atuais = { q: busca || undefined, situacao, tema, clima, uso: escopo === "todas" ? undefined : escopo };
  const com = (mudanca: Partial<Record<keyof typeof atuais, string | undefined>>) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...atuais, ...mudanca })) if (v) q.set(k, v);
    const t = q.toString();
    return `/${ctx.igrejaSlug}/musicas${t ? `?${t}` : ""}`;
  };
  const filtro = (st?: Situacao) => com({ situacao: st });
  const pilula = (ativo: boolean) =>
    `shrink-0 rounded-full border px-3 py-1 ${ativo ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-300 bg-white"}`;
  const ESCOPOS: { valor: FiltroUso; rotulo: string }[] = [
    { valor: "todas", rotulo: "Todas" },
    { valor: "tocadas", rotulo: "Já tocadas" },
    { valor: "nao-tocadas", rotulo: "Nunca tocadas" },
  ];

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-6">
      <div className="flex items-baseline justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Músicas</h1>
        <p className="text-sm text-slate-500">{todas.length} no repertório</p>
      </div>
      <Link
        href={`/${ctx.igrejaSlug}/musicas/explorar`}
        className="flex min-h-12 items-center justify-between rounded-xl border border-indigo-200 bg-indigo-50 px-4 text-sm font-medium text-indigo-900"
      >
        Explorar por ritmo e tema: da igreja, novas e em alta
        <span aria-hidden>→</span>
      </Link>
      <Link
        href={`/${ctx.igrejaSlug}/musicas/painel`}
        className="flex min-h-12 items-center justify-between rounded-xl border border-amber-200 bg-amber-50 px-4 text-sm font-medium text-amber-900"
      >
        Sugestões e números: boas para voltar, prontas para estrear, mais tocadas
        <span aria-hidden>→</span>
      </Link>

      <form role="search" className="sticky top-12 z-10 -mx-4 flex gap-2 bg-slate-50/95 px-4 py-2 backdrop-blur">
        <input
          name="q"
          type="search"
          defaultValue={busca}
          placeholder="Buscar por nome ou artista"
          aria-label="Buscar música"
          className="min-h-11 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-base"
        />
        {situacao && <input type="hidden" name="situacao" value={situacao} />}
        {tema && <input type="hidden" name="tema" value={tema} />}
        {clima && <input type="hidden" name="clima" value={clima} />}
        {escopo !== "todas" && <input type="hidden" name="uso" value={escopo} />}
        <button className="min-h-11 rounded-lg bg-slate-900 px-4 text-white">Buscar</button>
      </form>
      <nav aria-label="Filtrar por situação" className="-mx-4 flex gap-2 overflow-x-auto px-4 text-sm">
        <Link href={filtro()} className={`shrink-0 rounded-full border px-3 py-1 ${!situacao ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-300 bg-white"}`}>Todas</Link>
        {SITUACOES.map((st) => (
          <Link key={st} href={filtro(st)} className={`shrink-0 rounded-full border px-3 py-1 ${situacao === st ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-300 bg-white"}`}>
            {ROTULO_SITUACAO[st]} ({contagem.get(st)})
          </Link>
        ))}
      </nav>
      <nav aria-label="Filtrar por uso e clima" className="-mx-4 flex gap-2 overflow-x-auto px-4 text-sm">
        {ESCOPOS.map((e) => (
          <Link key={e.valor} href={com({ uso: e.valor === "todas" ? undefined : e.valor })} className={pilula(escopo === e.valor)}>
            {e.rotulo}
          </Link>
        ))}
        <span className="shrink-0 self-center text-slate-300">|</span>
        <Link href={com({ clima: clima === "animada" ? undefined : "animada" })} className={pilula(clima === "animada")}>Animadas</Link>
        <Link href={com({ clima: clima === "lenta" ? undefined : "lenta" })} className={pilula(clima === "lenta")}>Lentas / worship</Link>
      </nav>
      {temas.length > 0 && (
        <nav aria-label="Filtrar por tema" className="-mx-4 flex gap-2 overflow-x-auto px-4 text-sm">
          {temas.map((t) => (
            <Link key={t.tema} href={com({ tema: tema === t.tema ? undefined : t.tema })} className={pilula(tema === t.tema)}>
              #{t.tema} ({t.vezes})
            </Link>
          ))}
        </nav>
      )}
      {busca && (
        <p className="text-sm text-slate-500">
          {lista.length} {lista.length === 1 ? "resultado" : "resultados"} para “{busca}” ·{" "}
          <Link href={`/${ctx.igrejaSlug}/musicas`} className="text-indigo-700 underline">
            limpar
          </Link>
        </p>
      )}

      <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
        {lista.map((m) => {
          const u = uso.get(m.id);
          return (
            <li key={m.id}>
              <Link href={`/${ctx.igrejaSlug}/musicas/${m.id}`} className="flex min-h-16 items-center gap-3 px-4 py-2 hover:bg-slate-50">
                {m.capaUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={m.capaUrl} alt="" width={40} height={40} loading="lazy" className="h-10 w-10 shrink-0 rounded-md object-cover" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{m.titulo || "Sem título"}</span>
                  <span className="block truncate text-sm text-slate-500">
                    {[m.artista, m.bpm ? `${m.bpm} BPM` : null, u ? `${u.vezes}× · última ${formatarData(u.ultima).split(", ")[1]}` : "nunca tocada"]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
                {m.situacao !== "tirada" && <SeloSituacao situacao={m.situacao} />}
                <SeloTom tom={m.tomOriginal} />
              </Link>
            </li>
          );
        })}
        {lista.length === 0 && (
          <li className="p-4 text-slate-500">{busca ? `Nada encontrado para “${busca}”.` : "Nenhuma música cadastrada ainda."}</li>
        )}
      </ul>

      <Link
        href={`/${ctx.igrejaSlug}/musicas/catalogo${busca ? `?q=${encodeURIComponent(busca)}` : ""}`}
        className="flex min-h-12 items-center justify-between rounded-xl border border-indigo-200 bg-indigo-50/60 px-4 font-medium text-indigo-800"
      >
        {busca && lista.length === 0 ? `Procurar “${busca}” no catálogo` : "Buscar músicas no catálogo (Deezer)"}
        <span aria-hidden>→</span>
      </Link>

      {pode(ctx.papel, "editar_repertorio") && (
        <details className="group rounded-xl border border-slate-200 bg-white">
          <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-4 font-medium text-indigo-700">
            <span className="text-xl leading-none transition group-open:rotate-45">+</span> Nova música
          </summary>
          <div className="border-t border-slate-100 p-4">
            <FormularioMusica igreja={ctx.igrejaSlug} />
          </div>
        </details>
      )}
    </main>
  );
}
