import Link from "next/link";
import { notFound } from "next/navigation";
import { historicoDaMusica } from "@/lib/db/cultos";
import { obterMusica } from "@/lib/db/musicas";
import { formatarData } from "@/lib/dominio/datas";
import { segmentarLinha, TONS_MAIORES } from "@/lib/dominio/graus";
import { interpretarTom } from "@/lib/dominio/tom";
import { exigirContexto, obterDb } from "@/lib/servidor";

export const dynamic = "force-dynamic";

type Modo = "graus" | "acordes" | "ambos";
const MODOS: { valor: Modo; rotulo: string }[] = [
  { valor: "graus", rotulo: "Graus" },
  { valor: "acordes", rotulo: "Acordes" },
  { valor: "ambos", rotulo: "Graus + acordes" },
];

export default async function TelaMusica({
  params,
  searchParams,
}: {
  params: Promise<{ igreja: string; id: string }>;
  searchParams: Promise<{ tom?: string; modo?: string }>;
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
  const link = (mudanca: { tom?: string; modo?: Modo }) => {
    const q = new URLSearchParams();
    const t = mudanca.tom ?? tom;
    if (t) q.set("tom", t);
    q.set("modo", mudanca.modo ?? modo);
    return `${base}?${q.toString()}`;
  };
  const semMenor = (t: string | null) => (t ? t.replace(/m$/, "") : null);

  const detalhes = [
    musica.artista,
    musica.tomOriginal ? `Tom original ${musica.tomOriginal}` : "Tom original não informado",
    musica.bpm ? `${musica.bpm} BPM` : null,
    musica.compasso,
  ].filter(Boolean);

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-6 py-10">
      <header className="flex flex-col gap-1">
        <Link href={`/${ctx.igrejaSlug}/musicas`} className="text-sm text-slate-500">
          ← Músicas · {ctx.igrejaNome}
        </Link>
        <h1 className="text-2xl font-semibold">{musica.titulo || "Sem título"}</h1>
        <p className="text-sm text-slate-500">{detalhes.join(" · ")}</p>
      </header>

      <section className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-16 text-sm text-slate-500">Tom</span>
          {TONS_MAIORES.map((t) => {
            const atual = semMenor(tom) === t;
            const original = semMenor(musica.tomOriginal) === t;
            return (
              <Link
                key={t}
                href={link({ tom: t, modo: modo === "graus" ? "acordes" : modo })}
                aria-current={atual ? "true" : undefined}
                title={original ? "Tom original" : undefined}
                className={`min-w-10 rounded-md border px-2 py-1 text-center text-sm ${
                  atual ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-200 hover:border-slate-400"
                } ${original && !atual ? "font-semibold underline" : ""}`}
              >
                {t}
              </Link>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-16 text-sm text-slate-500">Mostrar</span>
          {MODOS.map((m) => (
            <Link
              key={m.valor}
              href={link({ modo: m.valor })}
              aria-current={modo === m.valor ? "true" : undefined}
              className={`rounded-md border px-3 py-1 text-sm ${
                modo === m.valor ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-200 hover:border-slate-400"
              } ${!tom && m.valor !== "graus" ? "pointer-events-none opacity-40" : ""}`}
            >
              {m.rotulo}
            </Link>
          ))}
        </div>
        {!tom && <p className="text-sm text-slate-500">Escolha um tom para ver os acordes.</p>}
        {tom && modo !== "graus" && (
          <p className="text-xs text-slate-400">
            Acordes calculados a partir dos graus, só na tela. O texto anotado não é alterado.
          </p>
        )}
      </section>

      {musica.observacoes && (
        <p className="whitespace-pre-line rounded-lg bg-amber-50 p-4 text-sm text-amber-900">{musica.observacoes}</p>
      )}

      <section className="flex flex-col gap-5">
        {musica.partes.map((parte) => (
          <article key={parte.id} className="flex flex-col gap-2">
            <h2 className="font-medium text-slate-700">{parte.titulo}</h2>
            <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white p-4 font-mono text-base leading-relaxed">
              {parte.conteudo.split("\n").map((linha, i) => (
                <Linha key={i} linha={linha} tom={tom} modo={modo} />
              ))}
            </div>
          </article>
        ))}
        {musica.partes.length === 0 && <p className="text-slate-500">Esta música ainda não tem partes anotadas.</p>}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="font-medium text-slate-700">
          Histórico{" "}
          <span className="text-sm font-normal text-slate-500">
            {usos.length === 0 ? "· ainda não aparece em nenhum culto" : `· ${usos.length} ${usos.length === 1 ? "culto" : "cultos"}`}
          </span>
        </h2>
        {usos.length > 0 && (
          <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white text-sm">
            {usos.map((u) => (
              <li key={u.cultoId}>
                <Link href={`/${ctx.igrejaSlug}/cultos/${u.cultoId}`} className="flex justify-between gap-4 p-3 hover:bg-slate-50">
                  <span>{u.nome}</span>
                  <span className="text-slate-500">{formatarData(u.data)}</span>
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
            <span className="text-sm font-semibold text-indigo-700">{s.acorde}</span>
            <span>{s.texto}</span>
          </span>
        );
      })}
      {linha === "" && " "}
    </div>
  );
}
