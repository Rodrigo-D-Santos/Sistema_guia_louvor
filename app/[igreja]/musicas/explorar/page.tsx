import type { Metadata } from "next";
import Link from "next/link";
import { LinhaSugestao, pilula } from "@/app/_ui/linha-sugestao";
import { SeloTom } from "@/app/_ui/tom";
import { adicionarDoRepertorio, adicionarFaixaAoCulto, adicionarNovaAoCulto } from "@/app/[igreja]/cultos/acoes";
import { BotaoAdicionar } from "@/app/[igreja]/cultos/formularios";
import { listarEmAlta, type FaixaCatalogo } from "@/lib/catalogo/deezer";
import { obterCulto, resumoDeUso, podeMontarRepertorio } from "@/lib/db/cultos";
import { listarMusicas } from "@/lib/db/musicas";
import { combinaComBusca, linksDeBusca, melhorFicha } from "@/lib/dominio/busca";
import {
  classificar, comClassificacao, foraDoRepertorio, lerRitmo, lerTema, ROTULO_TEMA, TEMAS,
  type Classificacao,
} from "@/lib/dominio/classificacao";
import { pode } from "@/lib/dominio/permissoes";
import { exigirContexto, obterDb } from "@/lib/servidor";

export const metadata: Metadata = { title: "Explorar músicas" };
export const dynamic = "force-dynamic";

const FONTES = [
  { valor: "igreja", rotulo: "Da igreja" },
  { valor: "novas", rotulo: "Novas para a igreja" },
  { valor: "alta", rotulo: "Em alta" },
] as const;
const MAXIMO = 60;

// Procurar por ritmo e tema, no repertório da igreja e fora dele. Vindo de um culto (?culto=),
// cada música tem o botão de adicionar direto nele.
export default async function Explorar({
  params,
  searchParams,
}: {
  params: Promise<{ igreja: string }>;
  searchParams: Promise<{ fonte?: string; ritmo?: string; tema?: string; q?: string; culto?: string }>;
}) {
  const { igreja } = await params;
  const ctx = await exigirContexto(igreja);
  const db = obterDb();
  const sp = await searchParams;
  const fonte = FONTES.find((f) => f.valor === sp.fonte)?.valor ?? "igreja";
  const ritmo = lerRitmo(sp.ritmo);
  const tema = lerTema(sp.tema);
  const busca = (sp.q ?? "").trim().slice(0, 100);
  const culto = sp.culto ? await obterCulto(db, ctx, sp.culto) : null;
  const paraCulto = culto && !culto.arquivadoEm && !culto.encerradoEm && (await podeMontarRepertorio(obterDb(), ctx, culto.id)) ? culto : null;
  // Quem monta o repertório deste culto também pode trazer música nova para ele.
  const podeCriar = Boolean(paraCulto) || pode(ctx.papel, "editar_repertorio");
  const noCulto = new Set(paraCulto?.itens.flatMap((i) => (i.musicaId ? [i.musicaId] : [])) ?? []);

  const [fichas, uso] = await Promise.all([listarMusicas(db, ctx), resumoDeUso(db, ctx)]);
  const passa = (c: Classificacao, m: { titulo: string; artista: string | null }) =>
    (!ritmo || c.ritmo === ritmo) && (!tema || c.temas.includes(tema)) && combinaComBusca(m, busca);

  const daIgreja =
    fonte === "igreja"
      ? fichas.map(comClassificacao)
          .filter((m) => passa({ ritmo: lerRitmo(m.clima ?? undefined) ?? null, temas: m.temas }, m))
          .sort((a, b) => (uso.get(b.id)?.vezes ?? 0) - (uso.get(a.id)?.vezes ?? 0) || a.titulo.localeCompare(b.titulo, "pt-BR"))
      : [];
  const novas = fonte === "novas" ? foraDoRepertorio(fichas).filter((c) => passa(c, c)).sort((a, b) => (b.ano ?? 0) - (a.ano ?? 0)) : [];
  let alta: (FaixaCatalogo & { classe: Classificacao })[] = [];
  let erroAlta = false;
  if (fonte === "alta") {
    try {
      alta = (await listarEmAlta()).map((f) => ({ ...f, classe: classificar(f) })).filter((f) => passa(f.classe, f));
    } catch {
      erroAlta = true;
    }
  }
  const total = daIgreja.length + novas.length + alta.length;

  const atuais = { fonte: fonte === "igreja" ? undefined : fonte, ritmo, tema, q: busca || undefined, culto: paraCulto?.id };
  const com = (mudanca: Partial<Record<keyof typeof atuais, string | undefined>>) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...atuais, ...mudanca })) if (v) q.set(k, v);
    return `/${ctx.igrejaSlug}/musicas/explorar${q.size > 0 ? `?${q}` : ""}`;
  };
  const ficha = (id: string) => `/${ctx.igrejaSlug}/musicas/${id}`;
  // Fora de um culto, a música nova entra no repertório pela tela do catálogo, que já existe.
  const noCatalogo = (titulo: string, artista: string) =>
    podeCriar && (
      <Link
        href={`/${ctx.igrejaSlug}/musicas/catalogo?q=${encodeURIComponent(`${titulo} ${artista}`)}`}
        className="flex min-h-10 shrink-0 items-center rounded-lg border border-slate-300 px-3 text-sm"
      >
        Adicionar
      </Link>
    );
  const jaNoCulto = <span className="shrink-0 text-sm text-emerald-700">✓ No culto</span>;

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-6">
      <header className="flex flex-col gap-1">
        <Link href={paraCulto ? `/${ctx.igrejaSlug}/cultos/${paraCulto.id}/sugestoes` : `/${ctx.igrejaSlug}/musicas`} className="text-sm text-slate-500">
          ← {paraCulto ? `Sugestões para ${paraCulto.nome}` : "Músicas"}
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">Explorar músicas</h1>
      </header>

      <form role="search" className="flex gap-2">
        <input
          name="q" type="search" defaultValue={busca} placeholder="Nome ou artista" aria-label="Buscar música"
          className="min-h-11 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-base"
        />
        {Object.entries(atuais).map(([k, v]) => (v && k !== "q" ? <input key={k} type="hidden" name={k} value={v} /> : null))}
        <button className="min-h-11 rounded-lg bg-slate-900 px-4 text-white">Buscar</button>
      </form>

      <nav aria-label="Onde procurar" className="flex flex-wrap gap-2">
        {FONTES.map((f) => (
          <Link key={f.valor} href={com({ fonte: f.valor })} aria-current={fonte === f.valor ? "true" : undefined} className={pilula(fonte === f.valor)}>
            {f.rotulo}
          </Link>
        ))}
      </nav>
      <nav aria-label="Ritmo" className="flex flex-wrap gap-2">
        <Link href={com({ ritmo: undefined })} className={pilula(!ritmo)}>Qualquer ritmo</Link>
        <Link href={com({ ritmo: "animada" })} className={pilula(ritmo === "animada")}>Rápidas</Link>
        <Link href={com({ ritmo: "lenta" })} className={pilula(ritmo === "lenta")}>Lentas</Link>
      </nav>
      <nav aria-label="Tema" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {TEMAS.map((t) => (
          <Link key={t} href={com({ tema: tema === t ? undefined : t })} aria-current={tema === t ? "true" : undefined} className={pilula(tema === t)}>
            {ROTULO_TEMA[t]}
          </Link>
        ))}
      </nav>

      {erroAlta ? (
        <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">A lista em alta não respondeu agora. Tente de novo em instantes.</p>
      ) : (
        <p className="text-sm text-slate-500">
          {total} {total === 1 ? "música" : "músicas"}
          {total > MAXIMO ? `, mostrando ${MAXIMO}` : ""}
          {fonte === "alta" ? " · playlist Gospel Mais Tocadas (Filtr Brasil, Deezer)" : ""}
          {fonte === "alta" && (ritmo || tema) ? " · só as que já têm ritmo e tema conhecidos" : ""}
        </p>
      )}

      {total > 0 && (
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
          {daIgreja.slice(0, MAXIMO).map((m) => (
            <LinhaSugestao
              key={m.id} titulo={m.titulo} artista={m.artista} href={ficha(m.id)}
              ritmo={lerRitmo(m.clima ?? undefined) ?? null} temas={m.temas}
              detalhe={uso.has(m.id) ? `tocada em ${uso.get(m.id)!.vezes} ${uso.get(m.id)!.vezes === 1 ? "culto" : "cultos"}` : "nunca tocada"}
            >
              <SeloTom tom={m.tomOriginal} />
              {paraCulto && (noCulto.has(m.id) ? jaNoCulto : <BotaoAdicionar acao={adicionarDoRepertorio.bind(null, ctx.igrejaSlug, paraCulto.id, m.id)} />)}
            </LinhaSugestao>
          ))}
          {novas.slice(0, MAXIMO).map((c) => (
            <LinhaSugestao
              key={`${c.titulo}:${c.artista}`} titulo={c.titulo} artista={c.artista}
              ouvir={linksDeBusca(c.titulo, c.artista).youtube} ritmo={c.ritmo} temas={c.temas}
            >
              {paraCulto && podeCriar
                ? <BotaoAdicionar acao={adicionarNovaAoCulto.bind(null, ctx.igrejaSlug, paraCulto.id, c.titulo, c.artista)} />
                : noCatalogo(c.titulo, c.artista)}
            </LinhaSugestao>
          ))}
          {alta.slice(0, MAXIMO).map((f) => {
            const existente = melhorFicha(fichas, f);
            return (
              <LinhaSugestao
                key={f.id} titulo={f.titulo} artista={f.artista} href={existente && ficha(existente.id)}
                ouvir={f.link} ritmo={f.classe.ritmo} temas={f.classe.temas}
                detalhe={existente ? "já está no repertório" : undefined}
              >
                {paraCulto && existente
                  ? noCulto.has(existente.id) ? jaNoCulto : <BotaoAdicionar acao={adicionarDoRepertorio.bind(null, ctx.igrejaSlug, paraCulto.id, existente.id)} />
                  : paraCulto && podeCriar
                    ? <BotaoAdicionar acao={adicionarFaixaAoCulto.bind(null, ctx.igrejaSlug, paraCulto.id, f.id)} />
                    : !existente && noCatalogo(f.titulo, f.artista)}
              </LinhaSugestao>
            );
          })}
        </ul>
      )}
      {total === 0 && !erroAlta && (
        <p className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-600">
          Nada com esses filtros. Tire um deles ou veja em outra lista acima.
        </p>
      )}
    </main>
  );
}
