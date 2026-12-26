"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { enderecoPlayerChordify } from "@/lib/dominio/chordify";
import { chavePosicaoPalco, lerPosicao, textoPosicao } from "@/lib/dominio/palco";

type Item = {
  id: string;
  titulo: string;
  tomCombinado: string | null;
  tom: string | null;
  cantor: string | null;
  observacao: string | null;
  letra: string | null;
  partes: { id: string; titulo: string; conteudo: string; acordes: string | null }[];
  cifra: string | null;
  cifraSemTomConfirmado: boolean;
  bpm: number | null;
  compasso: string | null;
  mapa: string | null;
  notasVs: string | null;
};

// Cada um vê o que precisa (RF-30/RF-31): cantor a letra, músico os graus ou os acordes no tom.
// A escolha fica guardada no aparelho e vale para todas as músicas do culto.
type Visao = "letra" | "graus" | "acordes" | "cifra";
const ROTULO_VISAO: Record<Visao, string> = { letra: "Letra", graus: "Graus", acordes: "Acordes", cifra: "Cifra" };
const CHAVE_VISAO = "louvor:palco:visao";

function visoesDo(item: Item | undefined): Visao[] {
  if (!item) return [];
  const v: Visao[] = [];
  if (item.letra) v.push("letra");
  if (item.partes.length > 0) v.push("graus");
  if (item.partes.some((p) => p.acordes)) v.push("acordes");
  if (item.cifra) v.push("cifra");
  return v;
}

// Pedais Bluetooth de virar página mandam setas ou Page Up/Down (RF-32).
const VOLTAR = new Set(["ArrowLeft", "PageUp", "ArrowUp"]);
const AVANCAR = new Set(["ArrowRight", "PageDown", "ArrowDown"]);

export function Palco({ cultoId, nome, ordem, voltar }: { cultoId: string; nome: string; ordem: Item[]; voltar: string }) {
  const [indice, selecionar] = useState(0);
  const [preferida, definirPreferida] = useState<Visao>("letra");
  const [busca, definirBusca] = useState("");
  const [buscando, abrirBusca] = useState(false);
  const [codigoPlayer, definirCodigoPlayer] = useState("");
  const [player, definirPlayer] = useState<string | null>(null);
  const [playerVisivel, mostrarPlayer] = useState(false);
  const [erroPlayer, definirErroPlayer] = useState(false);
  const campoBusca = useRef<HTMLInputElement>(null);
  const conteudo = useRef<HTMLElement>(null);
  const item = ordem[indice];
  const ultimo = ordem.length - 1;

  useEffect(() => {
    const salva = window.localStorage.getItem(CHAVE_VISAO);
    if (salva && salva in ROTULO_VISAO) definirPreferida(salva as Visao);
  }, []);

  // Se a página recarregar no meio do culto (ex.: a internet caiu), volta para a música em que estava.
  const posicaoRestaurada = useRef(false);
  useEffect(() => {
    if (posicaoRestaurada.current) return;
    posicaoRestaurada.current = true;
    let guardado: string | null = null;
    try {
      guardado = window.localStorage.getItem(chavePosicaoPalco(cultoId));
    } catch {}
    selecionar(lerPosicao(ordem.map((i) => i.id), guardado));
  }, [cultoId, ordem]);

  useEffect(() => {
    if (!posicaoRestaurada.current || !item) return;
    try {
      window.localStorage.setItem(chavePosicaoPalco(cultoId), textoPosicao(item.id, indice));
    } catch {}
  }, [cultoId, indice, item]);

  function escolherVisao(v: Visao) {
    definirPreferida(v);
    window.localStorage.setItem(CHAVE_VISAO, v);
  }

  const visoes = visoesDo(item);
  const visao: Visao | null = visoes.includes(preferida)
    ? preferida
    : (preferida === "acordes" && visoes.includes("graus") ? "graus" : visoes[0]) ?? null;

  useEffect(() => {
    if (conteudo.current) conteudo.current.scrollTop = 0;
  }, [indice, visao]);

  useEffect(() => {
    if (buscando) campoBusca.current?.focus();
  }, [buscando]);

  useEffect(() => {
    if (ultimo < 0) return;
    function porTeclado(evento: KeyboardEvent) {
      if (buscando || playerVisivel || evento.target instanceof HTMLInputElement) return;
      if (evento.altKey || evento.ctrlKey || evento.metaKey || evento.shiftKey) return;
      if (!VOLTAR.has(evento.key) && !AVANCAR.has(evento.key)) return;
      evento.preventDefault();
      const passo = VOLTAR.has(evento.key) ? -1 : 1;
      selecionar((posicao) => Math.max(0, Math.min(ultimo, posicao + passo)));
    }
    window.addEventListener("keydown", porTeclado);
    return () => window.removeEventListener("keydown", porTeclado);
  }, [buscando, playerVisivel, ultimo]);

  function buscarCifra(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const termo = busca.trim();
    if (!termo) return;
    const provedor = (evento.nativeEvent as SubmitEvent).submitter?.getAttribute("value");
    const url = new URL("https://www.google.com/search");
    const site = provedor === "chordify" ? "chordify.net/chords" : "cifraclub.com.br";
    url.searchParams.set("q", `site:${site} ${termo}`);
    window.open(url.toString(), "_blank", "noopener,noreferrer");
  }

  function abrirPlayer(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const endereco = enderecoPlayerChordify(codigoPlayer);
    definirErroPlayer(!endereco);
    if (!endereco) return;
    definirPlayer(endereco);
    abrirBusca(false);
    mostrarPlayer(true);
  }

  const botao = "min-h-14 rounded-xl bg-indigo-600 px-2 text-lg font-semibold text-white enabled:hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-400";
  return (
    <main data-modo-palco className="flex h-dvh flex-col overflow-hidden bg-slate-950 text-white">
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-800 px-4 py-2">
        <span className="truncate text-slate-300">{nome}</span>
        {playerVisivel ? (
          <button type="button" className="min-h-11 shrink-0 rounded-lg border border-slate-500 px-2" onClick={() => mostrarPlayer(false)}>
            Voltar à ordem
          </button>
        ) : <button
          type="button"
          aria-expanded={buscando}
          aria-controls="palco-busca"
          className="min-h-11 shrink-0 rounded-lg border border-slate-500 px-2"
          onClick={() => abrirBusca(!buscando)}
        >
          {buscando ? "Fechar busca" : "Buscar cifra"}
        </button>}
        <Link href={voltar} className="flex min-h-11 shrink-0 items-center px-2 underline">Sair do palco</Link>
      </header>
      <div id="palco-busca" hidden={!buscando} className="max-h-[55dvh] shrink-0 overflow-auto border-b border-slate-800 px-4 py-3">
        <form role="search" aria-label="Buscar cifras externas" onSubmit={buscarCifra} className="mx-auto flex max-w-4xl flex-wrap items-center gap-2">
          <input
            ref={campoBusca}
            type="search"
            required
            maxLength={150}
            aria-label="Nome da música, artista ou trecho"
            placeholder="Música, artista ou trecho"
            enterKeyHint="search"
            value={busca}
            onChange={(evento) => definirBusca(evento.target.value)}
            className="min-h-12 min-w-0 flex-1 rounded-lg border border-slate-500 bg-slate-900 px-3 text-base"
          />
          <button type="submit" value="cifraclub" disabled={!busca.trim()} className={botao}>Buscar no Cifra Club ↗</button>
          <button type="submit" value="chordify" disabled={!busca.trim()} className="min-h-11 px-2 text-indigo-200 underline disabled:text-slate-400">Chordify ↗</button>
        </form>
        <details className="mx-auto mt-2 max-w-4xl text-sm">
          <summary className="cursor-pointer py-2 text-slate-300">Já tenho um player do Chordify</summary>
          <form onSubmit={abrirPlayer}>
          <label htmlFor="codigo-chordify" className="block text-sm text-slate-300">Cole o código de Incorporar (Embed) da gravação escolhida.</label>
          <div className="mt-1 flex flex-wrap gap-2">
            <input id="codigo-chordify" maxLength={2000} autoComplete="off" placeholder="Código ou endereço do player" value={codigoPlayer}
              onChange={(evento) => { definirCodigoPlayer(evento.target.value); definirErroPlayer(false); }}
              className="min-h-12 min-w-0 flex-1 rounded-lg border border-slate-500 bg-slate-900 px-3 text-base" />
            <button type="submit" className={botao} disabled={!codigoPlayer.trim()}>Ver aqui</button>
          </div>
          {erroPlayer && <p role="alert" className="mt-2 text-amber-100">Copie o código em Incorporar (Embed). O link da página da música é diferente.</p>}
          </form>
        </details>
        {player && <button type="button" className="mt-1 min-h-11 text-indigo-200 underline" onClick={() => { abrirBusca(false); mostrarPlayer(true); }}>Reabrir última cifra</button>}
      </div>
      {playerVisivel && player && (
        <section aria-label="Player externo" className="flex min-h-0 flex-1 flex-col">
          <p className="px-4 py-2 text-sm text-slate-300">Acordes da gravação escolhida. Confira o tom antes de tocar.</p>
          <iframe src={player} title="Chordify — grade de acordes" allowFullScreen className="w-full flex-1 bg-white" />
        </section>
      )}
      <section ref={conteudo} hidden={playerVisivel} className="flex-1 overflow-auto px-4 py-5 sm:px-8">
        {item ? (
          <div className="mx-auto max-w-4xl">
            <div aria-live="polite" className="mb-5 space-y-2">
              <p className="text-slate-300">{indice + 1} de {ordem.length}{item.cantor ? ` · ${item.cantor}` : ""}</p>
              <h1 className="break-words text-3xl font-bold sm:text-5xl">{item.titulo}</h1>
              <p className="text-xl font-semibold text-indigo-200">
                {item.tom ? `${item.tomCombinado ? "Tom do culto" : "Tom original"} · ${item.tom}` : "Tom a definir"}
              </p>
            </div>
            {(item.bpm || item.compasso || item.mapa) && (
              <p className="mb-3 text-lg text-slate-200">
                {[item.bpm ? `${item.bpm} BPM` : null, item.compasso].filter(Boolean).join(" · ")}
                {item.mapa && <span className="block text-base text-slate-300">{item.mapa}</span>}
              </p>
            )}
            {item.notasVs && <p className="mb-3 whitespace-pre-wrap rounded-lg bg-slate-800 px-3 py-2 text-cyan-100">VS: {item.notasVs}</p>}
            {item.observacao && <p className="mb-5 whitespace-pre-wrap break-words text-amber-100">{item.observacao}</p>}
            {visoes.length > 1 && (
              <div role="tablist" aria-label="O que mostrar" className="mb-4 flex flex-wrap gap-2">
                {visoes.map((v) => (
                  <button
                    key={v}
                    type="button"
                    role="tab"
                    aria-selected={visao === v}
                    onClick={() => escolherVisao(v)}
                    className={`min-h-11 rounded-lg border px-4 ${visao === v ? "border-indigo-400 bg-indigo-600" : "border-slate-500"}`}
                  >
                    {ROTULO_VISAO[v]}
                  </button>
                ))}
              </div>
            )}
            {visao === "cifra" ? (
              <>
                {item.cifraSemTomConfirmado && <p className="mb-3 text-amber-100">Cifra sem tom de origem confirmado. Confira os acordes antes de tocar.</p>}
                <pre className="overflow-x-auto pb-4 text-xl leading-relaxed">{item.cifra}</pre>
              </>
            ) : visao === "letra" ? (
              <p className="whitespace-pre-wrap break-words text-2xl leading-relaxed sm:text-4xl">{item.letra}</p>
            ) : visao === "graus" || visao === "acordes" ? (
              item.partes.map((parte) => (
                <article key={parte.id} className="mb-5">
                  <h2 className="mb-2 text-lg font-semibold text-indigo-200">{parte.titulo}</h2>
                  <p className="whitespace-pre-wrap break-words font-mono text-xl leading-relaxed">
                    {visao === "acordes" ? parte.acordes ?? parte.conteudo : parte.conteudo}
                  </p>
                </article>
              ))
            ) : (
              <p className="text-lg text-slate-300">Sem letra ou cifra cadastrada para este item.</p>
            )}
          </div>
        ) : (
          <p className="text-xl">O repertório deste culto ainda não foi montado.</p>
        )}
      </section>
      {item && !playerVisivel && (
        <footer className="grid shrink-0 grid-cols-2 gap-3 border-t border-slate-800 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button type="button" className={botao} disabled={indice === 0} onClick={() => selecionar(indice - 1)}>← Anterior</button>
          <button type="button" className={botao} disabled={indice === ultimo} onClick={() => selecionar(indice + 1)}>Próxima →</button>
        </footer>
      )}
    </main>
  );
}
