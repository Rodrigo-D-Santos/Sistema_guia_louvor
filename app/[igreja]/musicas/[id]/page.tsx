import Link from "next/link";
import { melhorPlayer } from "@/lib/dominio/ciclo-culto";
import { linksDeBusca } from "@/lib/dominio/busca";
import { notFound } from "next/navigation";
import { historicoDaMusica } from "@/lib/db/cultos";
import { obterMusica } from "@/lib/db/musicas";
import { formatarData } from "@/lib/dominio/datas";
import { segmentarLinha, TONS_MAIORES } from "@/lib/dominio/graus";
import { interpretarTom } from "@/lib/dominio/tom";
import { ehLinhaDeAcordes, transporCifra } from "@/lib/dominio/cifra";
import { pode } from "@/lib/dominio/permissoes";
import { exigirContexto, obterDb } from "@/lib/servidor";
import { TamanhoFonte } from "@/app/_ui/tamanho-fonte";
import { SeloTom } from "@/app/_ui/tom";
import { SeloSituacao } from "@/app/_ui/situacao";
import { ROTULO_SITUACAO, SITUACOES } from "@/lib/dominio/musica";
import { mudarSituacao, puxarLetra } from "./acoes";

export const dynamic = "force-dynamic";

type Modo = "graus" | "acordes" | "ambos";
type Aba = "graus" | "cifra" | "letra";
const MODOS: { valor: Modo; rotulo: string }[] = [
  { valor: "graus", rotulo: "Graus" },
  { valor: "acordes", rotulo: "Acordes" },
  { valor: "ambos", rotulo: "Ambos" },
];

export default async function TelaMusica({
  params,
  searchParams,
}: {
  params: Promise<{ igreja: string; id: string }>;
  searchParams: Promise<{ tom?: string; modo?: string; aba?: string; letra?: string }>;
}) {
  const { igreja, id } = await params;
  const busca = await searchParams;
  const ctx = await exigirContexto(igreja);
  const [musica, usos] = await Promise.all([
    obterMusica(obterDb(), ctx, id),
    historicoDaMusica(obterDb(), ctx, id),
  ]);
  if (!musica) notFound();

  // O tom escolhido vem da URL (dá para compartilhar o link já no tom do culto).
  const tomPedido = busca.tom ? interpretarTom(busca.tom)?.texto ?? null : null;
  const tom = tomPedido ?? musica.tomOriginal;
  const modo: Modo = tom ? (MODOS.find((m) => m.valor === busca.modo)?.valor ?? "acordes") : "graus";
  const base = `/${ctx.igrejaSlug}/musicas/${musica.id}`;
  // Três jeitos de ler a mesma música: graus (escrita do ministério), cifra colada e letra.
  const abas = [
    musica.partes.length > 0 && { valor: "graus", rotulo: "Graus" },
    musica.cifra && { valor: "cifra", rotulo: "Cifra" },
    musica.letra && { valor: "letra", rotulo: "Letra" },
  ].filter(Boolean) as { valor: Aba; rotulo: string }[];
  const aba: Aba = abas.find((a) => a.valor === busca.aba)?.valor ?? abas[0]?.valor ?? "graus";
  const link = (mudanca: { tom?: string; modo?: Modo; aba?: Aba }) => {
    const q = new URLSearchParams();
    const t = mudanca.tom ?? tom;
    if (t) q.set("tom", t);
    q.set("modo", mudanca.modo ?? modo);
    q.set("aba", mudanca.aba ?? aba);
    return `${base}?${q.toString()}`;
  };
  const tomDaCifra = musica.tomCifra ?? musica.tomOriginal;
  const cifraNoTom = musica.cifra && tomDaCifra && tom ? transporCifra(musica.cifra, tomDaCifra, tom) : musica.cifra;
  const podeEditar = pode(ctx.papel, "editar_repertorio") || pode(ctx.papel, "editar_letras");
  const podeLetra = podeEditar;
  const semMenor = (t: string | null) => (t ? t.replace(/m$/, "") : null);

  const detalhes = [
    musica.artista,
    musica.tomOriginal ? `Tom original ${musica.tomOriginal}` : "Tom original não informado",
    musica.bpm ? `${musica.bpm} BPM` : null,
    musica.compasso,
    musica.clima === "animada" ? "Animada" : musica.clima === "lenta" ? "Lenta" : null,
  ].filter(Boolean);

  // Ouvir sem sair do app (RF-22): só o player oficial de cada serviço, nada de áudio nosso.
  const player = melhorPlayer([musica.linkVideo, musica.linkSpotify, musica.linkAudio]);
  // Links prontos sem cadastro: o salvo pela equipe, senão a busca do site já com título e artista.
  const externos = linksDeBusca(musica.titulo, musica.artista);
  const atalhos = [
    { rotulo: "Cifra Club", href: musica.linkCifra ?? externos.cifraClub },
    { rotulo: "Letra", href: musica.linkLetra ?? externos.letras },
    { rotulo: "YouTube", href: musica.linkVideo ?? externos.youtube },
    { rotulo: "Spotify", href: musica.linkSpotify ?? externos.spotify },
    ...(musica.linkAudio ? [{ rotulo: "Deezer", href: musica.linkAudio }] : []),
  ];
  const chip = (ativo: boolean) =>
    `flex h-9 min-w-9 shrink-0 items-center justify-center rounded-lg px-2 text-sm font-medium ${
      ativo ? "bg-indigo-600 text-white" : "border border-slate-200 bg-white text-slate-700"
    }`;

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-5 px-4 py-6">
      <header className="flex flex-col gap-1">
        <Link href={`/${ctx.igrejaSlug}/musicas`} className="text-sm text-slate-500">
          ← Músicas
        </Link>
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            {musica.capaUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={musica.capaUrl} alt="" width={56} height={56} className="h-14 w-14 shrink-0 rounded-lg object-cover" />
            )}
            <h1 className="text-2xl font-semibold tracking-tight">{musica.titulo || "Sem título"}</h1>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {podeEditar && (
              <Link href={`${base}/editar`} className="flex min-h-10 items-center rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700">
                Editar
              </Link>
            )}
            <SeloTom tom={tom} grande />
          </div>
        </div>
        <p className="text-sm text-slate-500">{detalhes.join(" · ")}</p>
        {pode(ctx.papel, "editar_repertorio") ? (
          <div role="group" aria-label="Situação do arranjo" className="flex flex-wrap items-center gap-1 text-sm">
            <span className="mr-1 text-slate-500">Situação:</span>
            {SITUACOES.map((st) =>
              st === musica.situacao ? (
                <SeloSituacao key={st} situacao={st} />
              ) : (
                <form key={st} action={mudarSituacao.bind(null, ctx.igrejaSlug, musica.id, st)}>
                  <button className="rounded-full border border-slate-200 px-2 py-0.5 text-xs text-slate-500 hover:border-slate-400">
                    {ROTULO_SITUACAO[st]}
                  </button>
                </form>
              ),
            )}
          </div>
        ) : (
          <div className="flex items-center gap-1 text-sm"><span className="text-slate-500">Situação:</span><SeloSituacao situacao={musica.situacao} /></div>
        )}
        <nav aria-label="Abrir em outros sites" className="mt-1 flex flex-wrap gap-2">
          {atalhos.map((a) => (
            <a
              key={a.rotulo}
              href={a.href}
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-slate-200 bg-white px-3 py-1 text-sm text-slate-600 hover:border-slate-400"
            >
              {a.rotulo} ↗
            </a>
          ))}
        </nav>
      </header>

      {/* Barra fixa: trocar tom e modo sem rolar de volta ao topo no meio da música. */}
      <section className="sticky top-12 z-10 -mx-4 flex flex-col gap-2 border-y border-slate-200 bg-slate-50/95 px-4 py-2 backdrop-blur">
        <div className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1" role="group" aria-label="Tom">
          {TONS_MAIORES.map((t) => {
            const atual = semMenor(tom) === t;
            const original = semMenor(musica.tomOriginal) === t;
            return (
              <Link
                key={t}
                href={link({ tom: t, modo: modo === "graus" ? "acordes" : modo })}
                aria-current={atual ? "true" : undefined}
                title={original ? "Tom original" : undefined}
                className={`${chip(atual)} ${original && !atual ? "ring-2 ring-indigo-200" : ""}`}
              >
                {t}
              </Link>
            );
          })}
        </div>
        <div className="flex items-center justify-between gap-2">
          {abas.length > 1 && (
            <div className="flex rounded-lg border border-slate-200 bg-white p-0.5" role="group" aria-label="Ver">
              {abas.map((a) => (
                <Link
                  key={a.valor}
                  href={link({ aba: a.valor })}
                  aria-current={aba === a.valor ? "true" : undefined}
                  className={`rounded-md px-3 py-1.5 text-sm ${aba === a.valor ? "bg-indigo-600 text-white" : "text-slate-600"}`}
                >
                  {a.rotulo}
                </Link>
              ))}
            </div>
          )}
          {aba === "graus" && (
          <div className="flex rounded-lg border border-slate-200 bg-white p-0.5" role="group" aria-label="Mostrar">
            {MODOS.map((m) => (
              <Link
                key={m.valor}
                href={link({ modo: m.valor })}
                aria-current={modo === m.valor ? "true" : undefined}
                className={`rounded-md px-3 py-1.5 text-sm ${
                  modo === m.valor ? "bg-slate-900 text-white" : "text-slate-600"
                } ${!tom && m.valor !== "graus" ? "pointer-events-none opacity-40" : ""}`}
              >
                {m.rotulo}
              </Link>
            ))}
          </div>
          )}
          <span className="ml-auto">
            <TamanhoFonte alvo="cifra" />
          </span>
        </div>
      </section>
      {!tom && <p className="text-sm text-slate-500">Escolha um tom para ver os acordes.</p>}

      {(musica.temas.length > 0 || musica.mapa || musica.notasVs) && (
        <section className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-4 text-sm">
          {musica.temas.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {musica.temas.map((t) => (
                <Link key={t} href={`/${ctx.igrejaSlug}/musicas?tema=${encodeURIComponent(t)}`} className="rounded-full bg-indigo-50 px-2 py-0.5 text-indigo-800">
                  #{t}
                </Link>
              ))}
            </div>
          )}
          {musica.mapa && <p><span className="text-slate-500">Mapa:</span> {musica.mapa}</p>}
          {musica.notasVs && <p className="whitespace-pre-line"><span className="text-slate-500">VS / som:</span> {musica.notasVs}</p>}
        </section>
      )}
      {player && (
        <details className="rounded-xl border border-slate-200 bg-white p-4">
          <summary className="cursor-pointer font-medium text-indigo-800">▶ Ouvir aqui ({player.fonte})</summary>
          <iframe
            src={player.src}
            title={`${musica.titulo} no ${player.fonte}`}
            loading="lazy"
            height={player.altura}
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            className="mt-3 w-full rounded-lg border-0"
          />
        </details>
      )}
      {musica.observacoes && (
        <p className="whitespace-pre-line break-words rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
          <TextoComLinks texto={musica.observacoes} />
        </p>
      )}

      <section id="cifra" className="flex flex-col gap-5 [--fonte-cifra:16px]">
        {aba === "cifra" && cifraNoTom && (
          <pre className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-4 font-mono text-[length:var(--fonte-cifra)] leading-relaxed">
            {cifraNoTom.split("\n").map((linha, i) =>
              ehLinhaDeAcordes(linha) ? (
                <span key={i} className="block font-semibold text-indigo-700">
                  {linha || " "}
                </span>
              ) : (
                <span key={i} className="block">
                  {linha || " "}
                </span>
              ),
            )}
          </pre>
        )}
        {aba === "letra" && musica.letra && musica.letraFonte && (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
            Letra puxada automaticamente ({musica.letraFonte}, base aberta mantida pela comunidade). Confira antes do culto;
            ao salvar em Editar, ela passa a contar como revisada pela equipe.
          </p>
        )}
        {!musica.letra && podeLetra && (
          <form action={puxarLetra.bind(null, ctx.igrejaSlug, musica.id)} className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-slate-300 p-4">
            <span className="flex-1 text-sm text-slate-600">
              {busca.letra === "nao-achou" ? "Não achei a letra desta versão. Você pode colar em Editar." : "Esta música ainda não tem letra."}
            </span>
            <button className="min-h-10 rounded-lg bg-indigo-600 px-3 text-sm font-medium text-white">Buscar letra automaticamente</button>
          </form>
        )}
        {aba === "letra" && musica.letra && (
          <div className="whitespace-pre-line rounded-xl border border-slate-200 bg-white p-5 text-[length:calc(var(--fonte-cifra)*1.15)] leading-relaxed">
            {musica.letra}
          </div>
        )}
        {aba === "graus" && musica.partes.map((parte) => (
          <article key={parte.id} className="flex flex-col gap-1.5">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-indigo-700">{parte.titulo}</h2>
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-4 font-mono text-[length:var(--fonte-cifra)] leading-relaxed">
              {parte.conteudo.split("\n").map((linha, i) => (
                <Linha key={i} linha={linha} tom={tom} modo={modo} />
              ))}
            </div>
          </article>
        ))}
        {abas.length === 0 && (
          <p className="rounded-xl border border-dashed border-slate-300 p-5 text-sm text-slate-600">
            Esta música ainda não tem graus, cifra nem letra.
            {podeEditar && (
              <>
                {" "}
                <Link href={`${base}/editar`} className="text-indigo-700 underline">
                  Adicionar agora
                </Link>
              </>
            )}
          </p>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-medium uppercase tracking-wide text-slate-500">
          Histórico · {usos.length === 0 ? "ainda não entrou em nenhum culto" : `${usos.length} ${usos.length === 1 ? "culto" : "cultos"}`}
        </h2>
        {usos.length > 0 && (
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white text-sm">
            {usos.map((u) => (
              <li key={u.cultoId}>
                <Link href={`/${ctx.igrejaSlug}/cultos/${u.cultoId}`} className="flex min-h-12 items-center justify-between gap-4 px-4 hover:bg-slate-50">
                  <span className="truncate">{u.nome}</span>
                  <span className="shrink-0 text-slate-500">{formatarData(u.data)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

function Linha({ linha, tom, modo }: { linha: string; tom: string | null; modo: Modo }) {
  if (!tom || modo === "graus") return <div className="whitespace-pre">{linha || " "}</div>;
  const segmentos = segmentarLinha(linha, tom);
  return (
    <div className={`whitespace-pre ${modo === "ambos" ? "flex items-end py-1" : ""}`}>
      {segmentos.map((s, i) => {
        if (s.tipo === "texto") return <span key={i}>{s.texto}</span>;
        if (modo === "acordes")
          return (
            <span key={i} className="font-semibold text-indigo-700">
              {s.acorde}
            </span>
          );
        return (
          <span key={i} className="inline-flex flex-col items-center leading-tight">
            <span className="text-[0.85em] font-semibold text-indigo-700">{s.acorde}</span>
            <span>{s.texto}</span>
          </span>
        );
      })}
      {linha === "" && " "}
    </div>
  );
}

// Endereços nas observações viram links (muitas anotações trazem a cifra ou o vídeo de referência).
function TextoComLinks({ texto }: { texto: string }) {
  return texto.split(/(https?:\/\/[^\s]+)/g).map((parte, i) =>
    /^https?:\/\//.test(parte) ? (
      <a key={i} href={parte} target="_blank" rel="noreferrer" className="underline">
        {parte.replace(/^https?:\/\/(www\.)?/, "").slice(0, 48)}
        {parte.length > 56 ? "…" : ""}
      </a>
    ) : (
      parte
    ),
  );
}
