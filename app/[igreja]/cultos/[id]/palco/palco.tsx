"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { enderecoPlayerChordify } from "@/lib/dominio/chordify";

type Item = {
  id: string;
  titulo: string;
  tomCombinado: string | null;
  tom: string | null;
  cantor: string | null;
  observacao: string | null;
  letra: string | null;
  partes: { id: string; titulo: string; conteudo: string }[];
  cifra: string | null;
  cifraSemTomConfirmado: boolean;
};

export function Palco({ nome, ordem, voltar }: { nome: string; ordem: Item[]; voltar: string }) {
  const [indice, selecionar] = useState(0);
  const [mostrarCifra, alternarCifra] = useState(false);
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
    if (conteudo.current) conteudo.current.scrollTop = 0;
  }, [indice, mostrarCifra]);

  useEffect(() => {
    if (buscando) campoBusca.current?.focus();
  }, [buscando]);

  useEffect(() => {
    if (ultimo < 0) return;
    function porTeclado(evento: KeyboardEvent) {
      if (buscando || playerVisivel || evento.target instanceof HTMLInputElement) return;
      if (evento.altKey || evento.ctrlKey || evento.metaKey || evento.shiftKey) return;
      if (evento.key !== "ArrowLeft" && evento.key !== "ArrowRight") return;
      evento.preventDefault();
      const passo = evento.key === "ArrowLeft" ? -1 : 1;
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

  const cifraVisivel = item?.cifra && (mostrarCifra || !item.letra);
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
            {item.observacao && <p className="mb-5 whitespace-pre-wrap break-words text-amber-100">{item.observacao}</p>}
            {item.letra && item.cifra && (
              <button type="button" onClick={() => alternarCifra(!mostrarCifra)} className="mb-4 min-h-11 rounded-lg border border-slate-500 px-3">
                {cifraVisivel ? "Ver letra" : "Ver cifra"}
              </button>
            )}
            {cifraVisivel ? (
              <>
                {item.cifraSemTomConfirmado && <p className="mb-3 text-amber-100">Cifra sem tom de origem confirmado. Confira os acordes antes de tocar.</p>}
                <pre className="overflow-x-auto pb-4 text-xl leading-relaxed">{item.cifra}</pre>
              </>
            ) : item.letra ? (
              <p className="whitespace-pre-wrap break-words text-2xl leading-relaxed sm:text-4xl">{item.letra}</p>
            ) : item.partes.length > 0 ? (
              item.partes.map((parte) => (
                <article key={parte.id} className="mb-5">
                  <h2 className="mb-2 text-lg font-semibold text-indigo-200">{parte.titulo}</h2>
                  <p className="whitespace-pre-wrap break-words font-mono text-xl leading-relaxed">{parte.conteudo}</p>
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
