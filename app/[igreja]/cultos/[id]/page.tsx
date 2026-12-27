import Link from "next/link";
import { notFound } from "next/navigation";
import { SeloTom } from "@/app/_ui/tom";
import { buscarNoCatalogo, type FaixaCatalogo } from "@/lib/catalogo/deezer";
import { obterCulto, podeMontarRepertorio, resumoDeUso, type ResumoUso } from "@/lib/db/cultos";
import { listarMusicas } from "@/lib/db/musicas";
import { ausencias, escalaDoCulto, vezesNoMes } from "@/lib/db/escalas";
import { listarPessoas, tonsDasPessoas } from "@/lib/db/pessoas";
import type { CultoItem, Musica } from "@/lib/db/schema";
import { combinaComBusca, lerFiltroUso, mesmaMusica, type FiltroUso } from "@/lib/dominio/busca";
import { formatarData } from "@/lib/dominio/datas";
import { FUNCOES_DE_VOZ, type Funcao } from "@/lib/dominio/escala";
import { TODOS_OS_TONS } from "@/lib/dominio/graus";
import { lideresDoCulto } from "@/lib/dominio/lembrete";
import { pode } from "@/lib/dominio/permissoes";
import { chaveTons, type TonsDaPessoa } from "@/lib/dominio/tons-pessoa";
import { exigirContexto, obterDb, urlPublica } from "@/lib/servidor";
import { linkWhatsapp, sugestoesDeHabitual, textoAviso } from "@/lib/dominio/ciclo-culto";
import { hojeEmBrasilia, proximoDomingo } from "@/lib/dominio/datas";
import { ROTULO_SITUACAO } from "@/lib/dominio/musica";
import { AvisarEquipe, FormularioDuplicar, FormularioEncerrar } from "./ciclo";
import {
  adicionarDoRepertorio,
  adicionarFaixaAoCulto,
  apagarCultoDeVez,
  aceitarHabitual,
  arquivarCulto,
  cadastrarPessoa,
  mudarResponsavel,
  reabrir,
  mudarOrdem,
  salvarComoHabitual,
  salvarItem,
  tirarItem,
} from "../acoes";
import { EscalaDoCulto } from "../../escalas/componentes";
import { SeloSituacao } from "@/app/_ui/situacao";
import { AtualizacaoAutomatica, GuardarCulto } from "@/app/_ui/offline";
import type { Situacao } from "@/lib/dominio/musica";
import { EditorItem } from "./editor-item";
import { BotaoAdicionar } from "../formularios";

export const dynamic = "force-dynamic";

// Duas formas de ver o mesmo culto: leitura (padrão, limpa, para ensaio e palco) e edição
// (?editar=1, para quem monta). Assim os botões não atrapalham quem só quer ler.
export default async function TelaCulto({
  params,
  searchParams,
}: {
  params: Promise<{ igreja: string; id: string }>;
  searchParams: Promise<{ editar?: string; q?: string; uso?: string }>;
}) {
  const { igreja, id } = await params;
  const ctx = await exigirContexto(igreja);
  const culto = await obterCulto(obterDb(), ctx, id);
  if (!culto) notFound();

  const podeMontar = pode(ctx.papel, "montar_culto");
  const arquivado = Boolean(culto.arquivadoEm);
  if (arquivado && !podeMontar) notFound();
  // Encerrado (RF-16): a ordem e os tons viram histórico; ninguém edita mais.
  const encerrado = Boolean(culto.encerradoEm);
  const montar = !arquivado && !encerrado && podeMontar;
  // Quem lidera este culto escolhe as músicas, mesmo com papel de músico ou cantor.
  const repertorioMeu = !arquivado && !encerrado && (montar || (await podeMontarRepertorio(obterDb(), ctx, culto.id)));
  const ajustar = !arquivado && !encerrado && pode(ctx.papel, "editar_tom_item");
  const busca = await searchParams;
  const editando = (repertorioMeu || ajustar) && busca.editar === "1";
  const repertorio = await listarMusicas(obterDb(), ctx);
  const tomOriginal = new Map(repertorio.map((m) => [m.id, m.tomOriginal]));
  const situacoes = new Map(repertorio.map((m) => [m.id, m.situacao]));

  const setlist = culto.itens.filter((i) => i.fonte === "setlist");
  const cifras = culto.itens.filter((i) => i.fonte === "cifra");
  const base = `/${ctx.igrejaSlug}/cultos/${culto.id}`;
  const escala = await escalaDoCulto(obterDb(), ctx, culto.id);
  const montarEscala = editando && !arquivado && !encerrado && pode(ctx.papel, "montar_escala");
  const pessoas = await listarPessoas(obterDb(), ctx);
  const lideres = lideresDoCulto(escala, culto.responsavelId);
  const aFrente = pessoas.filter((p) => lideres.includes(p.id)).map((p) => p.nome).join(" e ") || null;
  const liderNaEscala = escala.some((e) => e.funcao === "Ministro" && e.status !== "recusado");
  const cargaNoMes = montarEscala ? await vezesNoMes(obterDb(), ctx, culto.data) : new Map<string, number>();
  const naoPodem = montarEscala
    ? new Set((await ausencias(obterDb(), ctx, culto.data, culto.data)).map((a) => a.pessoaId))
    : new Set<string>();
  // Quem está escalado para cantar aparece primeiro em "Quem canta" (RF-44).
  const vozes = new Set(
    escala.filter((e) => FUNCOES_DE_VOZ.includes(e.funcao as Funcao) && e.status !== "recusado").map((e) => e.pessoaId),
  );
  const pessoasParaCantar = [...pessoas].sort((a, b) => Number(vozes.has(b.id)) - Number(vozes.has(a.id)));
  const tons =
    editando && ajustar
      ? await tonsDasPessoas(obterDb(), ctx, [...new Set(setlist.flatMap((i) => (i.musicaId ? [i.musicaId] : [])))], culto.id)
      : new Map<string, TonsDaPessoa>();
  const editavel: Editavel = {
    montar: editando && repertorioMeu,
    ajustar: editando && ajustar,
    igreja: ctx.igrejaSlug,
    cultoId: culto.id,
    pessoas: pessoasParaCantar.map((p) => ({ id: p.id, nome: p.nome })),
    tons,
  };

  const ordem = [...(setlist.length > 0 ? setlist : cifras)].sort((a, b) => a.posicao - b.posicao);
  const aviso = textoAviso({
    nome: culto.nome,
    data: culto.data,
    ocasiao: culto.ocasiao,
    responsavel: aFrente,
    itens: ordem.map((i) => {
      const st = i.musicaId ? situacoes.get(i.musicaId) : undefined;
      return {
        titulo: i.tituloRegistrado,
        tom: i.tomExecutado ?? i.tom ?? (i.musicaId ? tomOriginal.get(i.musicaId) ?? null : null),
        cantor: i.cantor,
        situacao: st === "nao_tirada" || st === "em_andamento" ? ROTULO_SITUACAO[st].toLowerCase() : null,
      };
    }),
    escala: escala.filter((e) => e.status !== "recusado").map((e) => ({ funcao: e.funcao, nome: e.nome })),
    link: `${urlPublica()}${base}`,
  });
  // Depois de encerrado: sugerir atualizar o tom habitual de quem cantou (nunca muda sozinho).
  const sugestoes =
    encerrado && pode(ctx.papel, "editar_tom_item")
      ? sugestoesDeHabitual(
          ordem.map((i) => ({ pessoaId: i.pessoaId, musicaId: i.musicaId, titulo: i.tituloRegistrado, cantor: i.cantor, tomExecutado: i.tomExecutado })),
          await tonsDasPessoas(obterDb(), ctx, [...new Set(ordem.flatMap((i) => (i.musicaId ? [i.musicaId] : [])))], culto.id),
        )
      : [];
  const passou = culto.data <= hojeEmBrasilia();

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
            {aFrente && <p className="text-sm text-slate-600">À frente: <strong className="font-medium">{aFrente}</strong></p>}
          </div>
          {(repertorioMeu || ajustar) && (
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
      {encerrado && !arquivado && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900">
          <span>Culto encerrado. A ordem e os tons tocados estão guardados no histórico.</span>
          {pode(ctx.papel, "administrar") && (
            <form action={reabrir.bind(null, ctx.igrejaSlug, culto.id)}>
              <button className="text-xs text-emerald-800 underline">Reabrir (engano)</button>
            </form>
          )}
        </div>
      )}
      {sugestoes.length > 0 && (
        <section className="flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <h2 className="text-sm font-medium text-amber-900">Atualizar o tom habitual?</h2>
          {sugestoes.map((s) => (
            <form
              key={`${s.pessoaId}:${s.musicaId}`}
              action={aceitarHabitual.bind(null, ctx.igrejaSlug, culto.id, s.pessoaId, s.musicaId, s.tom)}
              className="flex flex-wrap items-center gap-2 text-sm text-amber-950"
            >
              <span className="min-w-0 flex-1">
                {s.cantor} cantou <strong>{s.titulo}</strong> em <strong>{s.tom}</strong>
                {s.motivo === "repetiu" ? ` de novo (habitual: ${s.habitual})` : " (ainda sem tom habitual)"}.
              </span>
              <button className="min-h-9 rounded-lg bg-amber-600 px-3 text-white">Tornar {s.tom} o habitual</button>
            </form>
          ))}
        </section>
      )}
      {!arquivado && !editando && culto.itens.length > 0 && (
        <Link href={`${base}/palco`} className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-800 to-indigo-600 px-4 font-semibold text-white shadow-lg shadow-indigo-900/20 hover:from-indigo-900 hover:to-indigo-700">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden><path d="M8 5v14l11-7z" /></svg>
          Abrir modo palco
        </Link>
      )}
      {!arquivado && !editando && culto.itens.length > 0 && (
        <GuardarCulto
          urls={[
            base,
            `${base}/palco`,
            ...culto.itens.flatMap((i) => {
              if (!i.musicaId) return [];
              const t = i.tom ?? tomOriginal.get(i.musicaId) ?? null;
              return [`/${ctx.igrejaSlug}/musicas/${i.musicaId}${t ? `?tom=${encodeURIComponent(t)}` : ""}`];
            }),
          ]}
        />
      )}
      {!editando && <AtualizacaoAutomatica />}

      {culto.observacoes && (
        <p className="whitespace-pre-line rounded-xl bg-amber-50 p-4 text-sm text-amber-900">{culto.observacoes}</p>
      )}

      {(setlist.length > 0 || (cifras.length === 0 && editando)) && (
        <Lista titulo="Ordem do culto" itens={setlist} numerada editavel={editavel} tomOriginal={tomOriginal} situacoes={situacoes} />
      )}
      {setlist.length === 0 &&
        cifras.length === 0 &&
        !editando &&
        (repertorioMeu || ajustar ? (
          <div className="flex flex-col gap-2">
          {repertorioMeu && (
            <Link
              href={`${base}/sugestoes`}
              className="flex min-h-14 items-center justify-center rounded-2xl bg-indigo-600 px-4 text-center font-semibold text-white"
            >
              Ver sugestões de músicas
            </Link>
          )}
          <Link
            href={`${base}?editar=1`}
            className="rounded-xl border border-dashed border-indigo-300 p-5 text-center font-medium text-indigo-700"
          >
            + Montar o repertório
          </Link>
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-slate-300 p-5 text-sm text-slate-600">
            O repertório deste culto ainda não foi montado.
          </p>
        ))}
      {!editando && !arquivado && escala.length === 0 && pode(ctx.papel, "montar_escala") && (
        <Link href={`${base}?editar=1#escala`} className="rounded-xl border border-dashed border-indigo-300 p-4 text-center text-sm font-medium text-indigo-700">
          + Montar a escala deste culto
        </Link>
      )}
      {(escala.length > 0 || montarEscala) && (
        <EscalaDoCulto
          igreja={ctx.igrejaSlug}
          cultoId={culto.id}
          escala={escala}
          podeResponder={!arquivado}
          montar={montarEscala}
          pessoas={pessoas.map((p) => ({ id: p.id, nome: p.nome, funcoes: p.funcoes }))}
          vezesNoMes={cargaNoMes}
          indisponiveis={naoPodem}
        />
      )}
      {/* Com líder do time na escala, é ele quem está à frente: o campo só aparece sem um. */}
      {editando && montar && !liderNaEscala && (
        <form action={mudarResponsavel.bind(null, ctx.igrejaSlug, culto.id)} className="flex flex-wrap items-end gap-2 rounded-xl border border-slate-200 bg-white p-4">
          <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm text-slate-600">
            Quem está à frente do louvor
            <select name="responsavel" defaultValue={culto.responsavelId ?? ""} className="min-h-11 rounded-lg border border-slate-300 bg-white px-3 text-base text-slate-900">
              <option value="">Ninguém definido</option>
              {pessoas.map((p) => (
                <option key={p.id} value={p.id}>{p.nome}</option>
              ))}
            </select>
          </label>
          <button className={botao}>Salvar</button>
        </form>
      )}
      {!editando && !arquivado && ordem.length > 0 && <AvisarEquipe texto={aviso} whatsapp={linkWhatsapp(aviso)} />}
      {!editando && !arquivado && podeMontar && !encerrado && passou && setlist.length > 0 && (
        <FormularioEncerrar
          igreja={ctx.igrejaSlug}
          cultoId={culto.id}
          itens={[...setlist]
            .sort((a, b) => a.posicao - b.posicao)
            .map((i) => ({ id: i.id, titulo: i.tituloRegistrado, tom: i.tom ?? (i.musicaId ? tomOriginal.get(i.musicaId) ?? null : null), cantor: i.cantor }))}
        />
      )}
      {!editando && podeMontar && ordem.length > 0 && (
        <FormularioDuplicar igreja={ctx.igrejaSlug} cultoId={culto.id} dataSugerida={proximoDomingo()} ocasiao={culto.ocasiao} />
      )}
      {editando && montar && (
        <details className="rounded-xl border border-slate-200 bg-white p-4">
          <summary className="cursor-pointer font-medium text-indigo-800">
            Pessoas que cantam ({pessoas.length})
          </summary>
          <p className="my-2 text-sm text-slate-600">
            {pessoas.length > 0 ? pessoas.map((p) => p.nome).join(", ") : "Ninguém cadastrado ainda."}
          </p>
          <p className="mb-2 text-xs text-slate-500">
            {"Quem tem acesso à igreja já aparece aqui. Cadastre também quem canta e ainda não tem acesso."}
          </p>
          <form action={cadastrarPessoa.bind(null, ctx.igrejaSlug, culto.id)} className="flex gap-2">
            <input
              name="nome"
              required
              maxLength={120}
              placeholder="Nome de quem canta"
              aria-label="Nome de quem canta"
              className="min-h-10 min-w-0 flex-1 rounded-lg border border-slate-300 px-3"
            />
            <button className={botao}>Cadastrar</button>
          </form>
        </details>
      )}
      {editando && repertorioMeu && (
        <Link
          href={`${base}/sugestoes`}
          className="flex min-h-12 items-center justify-between rounded-xl border border-amber-200 bg-amber-50 px-4 text-sm font-medium text-amber-900"
        >
          Ver sugestões para este culto
          <span aria-hidden>→</span>
        </Link>
      )}
      {editando && repertorioMeu && (
        <BuscaNoCulto
          igreja={ctx.igrejaSlug}
          cultoId={culto.id}
          base={base}
          termo={(busca.q ?? "").trim().slice(0, 100)}
          filtro={lerFiltroUso(busca.uso)}
          repertorio={repertorio}
          uso={await resumoDeUso(obterDb(), ctx)}
          noCulto={new Set(setlist.map((i) => i.musicaId).filter((m): m is string => Boolean(m)))}
          podeCriar
        />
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
      {podeMontar && (arquivado || editando) && !culto.chaveImportacao && (
        <details className="rounded-xl border border-red-200 bg-white p-4">
          <summary className="cursor-pointer font-medium text-red-700">Apagar culto</summary>
          <p className="my-3 text-sm text-slate-600">
            Apaga de vez este culto e a ordem das músicas. Não dá para desfazer. As músicas continuam no repertório.
          </p>
          <form action={apagarCultoDeVez.bind(null, ctx.igrejaSlug, culto.id)}>
            <button className={`${botao} border-red-300 text-red-700`}>Apagar definitivamente</button>
          </form>
        </details>
      )}
    </main>
  );
}

type Editavel = {
  montar: boolean;
  ajustar: boolean;
  igreja: string;
  cultoId: string;
  pessoas: { id: string; nome: string }[];
  tons: Map<string, TonsDaPessoa>;
};

/** Pessoa que já está no item: a ligada pelo cadastro ou, nos itens antigos, a de mesmo nome. */
function quemDoItem(item: CultoItem, pessoas: Editavel["pessoas"]) {
  if (item.pessoaId) return { quem: item.pessoaId, semCadastro: null };
  const nome = item.cantor?.trim();
  if (!nome) return { quem: "", semCadastro: null };
  const pessoa = pessoas.find((p) => p.nome.toLowerCase() === nome.toLowerCase());
  return pessoa ? { quem: pessoa.id, semCadastro: null } : { quem: `texto:${nome}`, semCadastro: nome };
}

function tonsDoItem(musicaId: string | null, editavel: Editavel): Record<string, TonsDaPessoa> {
  if (!musicaId) return {};
  return Object.fromEntries(
    editavel.pessoas.flatMap((p) => {
      const t = editavel.tons.get(chaveTons(p.id, musicaId));
      return t ? [[p.id, t]] : [];
    }),
  );
}

const botao =
  "flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-3 text-sm disabled:opacity-30";

function Lista({
  titulo,
  itens,
  numerada,
  editavel,
  tomOriginal,
  situacoes,
}: {
  titulo: string;
  itens: CultoItem[];
  numerada: boolean;
  editavel: Editavel;
  tomOriginal: Map<string, string | null>;
  /** Situação do arranjo de cada música (RF-28): o que ainda falta tirar fica à vista. */
  situacoes?: Map<string, Situacao>;
}) {
  const { igreja, cultoId } = editavel;
  const ordenados = [...itens].sort((a, b) => a.posicao - b.posicao);
  const editando = editavel.montar || editavel.ajustar;
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-sm font-medium uppercase tracking-wide text-slate-500">{titulo}</h2>
      {ordenados.length === 0 && <p className="text-sm text-slate-500">Nenhuma música ainda.</p>}
      {ordenados.length > 0 && (
        <ol className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {ordenados.map((item, i) => {
            const original = item.musicaId ? (tomOriginal.get(item.musicaId) ?? null) : null;
            const tom = item.tomExecutado ?? item.tom ?? original;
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
                {(() => {
                  const st = item.musicaId ? situacoes?.get(item.musicaId) : undefined;
                  return st === "nao_tirada" || st === "em_andamento" ? <SeloSituacao situacao={st} /> : null;
                })()}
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
                      <EditorItem
                        salvar={salvarItem.bind(null, igreja, cultoId, item.id)}
                        salvarComoHabitual={
                          item.musicaId ? salvarComoHabitual.bind(null, igreja, cultoId, item.id, item.musicaId) : null
                        }
                        quemInicial={quemDoItem(item, editavel.pessoas).quem}
                        cantorSemCadastro={quemDoItem(item, editavel.pessoas).semCadastro}
                        tomInicial={item.tom ?? ""}
                        observacao={item.observacao ?? ""}
                        original={original}
                        pessoas={editavel.pessoas}
                        tons={tonsDoItem(item.musicaId, editavel)}
                        todosOsTons={TODOS_OS_TONS}
                      />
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

const FILTROS: { valor: FiltroUso; rotulo: string }[] = [
  { valor: "todas", rotulo: "Todas" },
  { valor: "tocadas", rotulo: "Já tocadas" },
  { valor: "nao-tocadas", rotulo: "Ainda não tocadas" },
];

// Montar o repertório sem sair do culto: uma busca só, que procura no repertório da igreja
// e no catálogo (Deezer). Um toque adiciona a versão escolhida; tom e cantor se ajustam depois
// na própria lista. A ficha da igreja é reaproveitada quando título e artista batem.
async function BuscaNoCulto({
  igreja,
  cultoId,
  base,
  termo,
  filtro,
  repertorio,
  uso,
  noCulto,
  podeCriar,
}: {
  igreja: string;
  cultoId: string;
  base: string;
  termo: string;
  filtro: FiltroUso;
  repertorio: Musica[];
  uso: Map<string, ResumoUso>;
  noCulto: Set<string>;
  podeCriar: boolean;
}) {
  const passaFiltro = (m: Musica) =>
    filtro === "todas" || (filtro === "tocadas" ? uso.has(m.id) : !uso.has(m.id));
  const daIgreja = repertorio
    .filter((m) => passaFiltro(m) && (termo ? combinaComBusca(m, termo) : true))
    .sort((a, b) => (uso.get(b.id)?.ultima ?? "").localeCompare(uso.get(a.id)?.ultima ?? "") || a.titulo.localeCompare(b.titulo))
    .slice(0, termo ? 20 : 8);

  let catalogo: FaixaCatalogo[] = [];
  let erroCatalogo = false;
  if (termo.length >= 2 && filtro !== "tocadas") {
    try {
      catalogo = await buscarNoCatalogo(termo, 10);
    } catch {
      erroCatalogo = true;
    }
  }
  // Faixa do catálogo que já é uma ficha da igreja aparece só uma vez (como da igreja).
  const fora = catalogo.filter((f) => !repertorio.some((m) => mesmaMusica(m, f)));
  const urlFiltro = (f: FiltroUso) =>
    `${base}?editar=1${termo ? `&q=${encodeURIComponent(termo)}` : ""}${f === "todas" ? "" : `&uso=${f}`}`;

  return (
    <section id="buscar" className="flex flex-col gap-3 rounded-xl border border-indigo-200 bg-indigo-50/50 p-4">
      <h2 className="text-sm font-medium text-indigo-900">Adicionar música</h2>
      <form role="search" action={`${base}#buscar`} className="flex min-w-0 gap-2">
        <input type="hidden" name="editar" value="1" />
        {filtro !== "todas" && <input type="hidden" name="uso" value={filtro} />}
        <input
          name="q"
          type="search"
          defaultValue={termo}
          placeholder="Nome, artista ou trecho"
          aria-label="Buscar música"
          className="min-h-11 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-base"
        />
        <button className="min-h-11 shrink-0 rounded-lg bg-slate-900 px-4 text-white">Buscar</button>
      </form>
      <nav className="flex flex-wrap gap-2" aria-label="Filtrar por uso">
        {FILTROS.map((f) => (
          <Link
            key={f.valor}
            href={`${urlFiltro(f.valor)}#buscar`}
            aria-current={filtro === f.valor ? "true" : undefined}
            className={`min-h-9 rounded-full border px-3 py-1.5 text-sm ${
              filtro === f.valor ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-300 bg-white text-slate-700"
            }`}
          >
            {f.rotulo}
          </Link>
        ))}
      </nav>

      {daIgreja.length > 0 && (
        <div className="flex flex-col gap-1">
          <h3 className="text-xs font-medium uppercase tracking-wide text-slate-500">
            {termo ? "No repertório da igreja" : "Tocadas recentemente"}
          </h3>
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
            {daIgreja.map((m) => {
              const u = uso.get(m.id);
              return (
                <li key={m.id} className="flex min-h-16 items-center gap-3 px-3 py-2">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{m.titulo}</span>
                    <span className="block truncate text-sm text-slate-500">
                      {[m.artista, m.tomOriginal ? `tom ${m.tomOriginal}` : null, u ? `${u.vezes}× · última ${formatarData(u.ultima)}` : "nunca tocada"]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </span>
                  {noCulto.has(m.id) ? (
                    <span className="shrink-0 text-sm text-emerald-700">✓ No culto</span>
                  ) : (
                    <BotaoAdicionar acao={adicionarDoRepertorio.bind(null, igreja, cultoId, m.id)} />
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {erroCatalogo && <p className="text-sm text-red-700">O catálogo não respondeu agora. Tente de novo em instantes.</p>}
      {fora.length > 0 && (
        <div className="flex flex-col gap-1">
          <h3 className="text-xs font-medium uppercase tracking-wide text-slate-500">Outras versões (catálogo Deezer)</h3>
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
            {fora.map((f) => (
              <li key={f.id} className="flex min-h-16 items-center gap-3 px-3 py-2">
                {f.capa ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={f.capa} alt="" width={48} height={48} loading="lazy" className="h-12 w-12 shrink-0 rounded-lg object-cover" />
                ) : (
                  <span className="h-12 w-12 shrink-0 rounded-lg bg-slate-100" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">
                    {f.titulo}
                    {f.versao && <span className="font-normal text-slate-500"> · {f.versao}</span>}
                  </span>
                  <span className="block truncate text-sm text-slate-500">
                    {[f.artista, f.album, f.bpm ? `${f.bpm} BPM` : null].filter(Boolean).join(" · ")}
                  </span>
                  <a href={f.link} target="_blank" rel="noreferrer" className="text-xs text-indigo-700 underline">
                    Ouvir esta versão ↗
                  </a>
                </span>
                {podeCriar && <BotaoAdicionar acao={adicionarFaixaAoCulto.bind(null, igreja, cultoId, f.id)} />}
              </li>
            ))}
          </ul>
        </div>
      )}
      {termo && daIgreja.length === 0 && fora.length === 0 && !erroCatalogo && (
        <p className="text-sm text-slate-500">Nada encontrado para “{termo}”{filtro !== "todas" ? " com este filtro" : ""}.</p>
      )}
    </section>
  );
}
