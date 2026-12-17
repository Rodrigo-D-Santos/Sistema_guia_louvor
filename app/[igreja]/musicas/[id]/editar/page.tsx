import Link from "next/link";
import { notFound } from "next/navigation";
import { FormularioAcao } from "@/app/_ui/formulario-acao";
import { obterMusica } from "@/lib/db/musicas";
import { pode } from "@/lib/dominio/permissoes";
import { exigirContexto, obterDb } from "@/lib/servidor";
import { apagarParte, gravarParte, novaParte, salvarDados, salvarLetra } from "../acoes";

export const dynamic = "force-dynamic";

const campo = "min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base";
const area = `${campo} font-mono text-sm leading-relaxed`;
const rotulo = "flex flex-col gap-1 text-sm font-medium text-slate-700";

export default async function EditarMusica({ params }: { params: Promise<{ igreja: string; id: string }> }) {
  const { igreja, id } = await params;
  const ctx = await exigirContexto(igreja);
  const musica = await obterMusica(obterDb(), ctx, id);
  if (!musica) notFound();
  const repertorio = pode(ctx.papel, "editar_repertorio");
  const letras = repertorio || pode(ctx.papel, "editar_letras");
  const voltar = `/${ctx.igrejaSlug}/musicas/${musica.id}`;

  if (!letras) {
    return (
      <main className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-6">
        <p className="rounded-xl border border-slate-200 bg-white p-5 text-slate-600">
          Seu papel nesta igreja permite ver as músicas, mas não editá-las. Peça ao líder do louvor se precisar.
        </p>
        <Link href={voltar} className="text-indigo-700 underline">
          Voltar para a música
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-6">
      <header className="flex flex-col gap-1">
        <Link href={voltar} className="text-sm text-slate-500">
          ← {musica.titulo}
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">Editar música</h1>
      </header>

      {repertorio && (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-medium uppercase tracking-wide text-slate-500">Dados e links</h2>
          <FormularioAcao acao={salvarDados.bind(null, ctx.igrejaSlug, musica.id)} rotulo="Salvar dados" className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="grid gap-3 sm:grid-cols-6">
              <label className={`${rotulo} sm:col-span-4`}>
                Título
                <input name="titulo" required defaultValue={musica.titulo} className={campo} />
              </label>
              <label className={`${rotulo} sm:col-span-2`}>
                Tom original
                <input name="tomOriginal" defaultValue={musica.tomOriginal ?? ""} placeholder="ex.: D, F#m" className={campo} />
              </label>
              <label className={`${rotulo} sm:col-span-4`}>
                Artista / banda
                <input name="artista" defaultValue={musica.artista ?? ""} className={campo} />
              </label>
              <label className={`${rotulo} sm:col-span-1`}>
                BPM
                <input name="bpm" type="number" min={20} max={300} defaultValue={musica.bpm ?? ""} className={campo} />
              </label>
              <label className={`${rotulo} sm:col-span-1`}>
                Compasso
                <input name="compasso" defaultValue={musica.compasso ?? ""} placeholder="4/4" className={campo} />
              </label>
              <label className={`${rotulo} sm:col-span-6`}>
                Observações
                <textarea name="observacoes" rows={3} defaultValue={musica.observacoes ?? ""} className={campo} />
              </label>
              <label className={`${rotulo} sm:col-span-2`}>
                Vídeo (YouTube)
                <input name="linkVideo" type="url" defaultValue={musica.linkVideo ?? ""} placeholder="https://" className={campo} />
              </label>
              <label className={`${rotulo} sm:col-span-2`}>
                Áudio (Spotify, Deezer…)
                <input name="linkAudio" type="url" defaultValue={musica.linkAudio ?? ""} placeholder="https://" className={campo} />
              </label>
              <label className={`${rotulo} sm:col-span-2`}>
                Cifra de referência
                <input name="linkCifra" type="url" defaultValue={musica.linkCifra ?? ""} placeholder="https://" className={campo} />
              </label>
              <label className={`${rotulo} sm:col-span-3`}>
                Spotify da versão
                <input name="linkSpotify" type="url" defaultValue={musica.linkSpotify ?? ""} placeholder="https://open.spotify.com/track/…" className={campo} />
              </label>
              <label className={`${rotulo} sm:col-span-3`}>
                Letra de referência
                <input name="linkLetra" type="url" defaultValue={musica.linkLetra ?? ""} placeholder="https://" className={campo} />
              </label>
            </div>
            <div className="grid gap-3 border-t border-slate-100 pt-3 sm:grid-cols-6">
              <p className="text-sm font-medium text-slate-700 sm:col-span-6">Para escolher e para tocar</p>
              <label className={`${rotulo} sm:col-span-2`}>
                Clima
                <select name="clima" defaultValue={musica.clima ?? ""} className={campo}>
                  <option value="">Não definido</option>
                  <option value="animada">Animada</option>
                  <option value="lenta">Lenta / worship</option>
                </select>
              </label>
              <label className={`${rotulo} sm:col-span-4`}>
                Temas (separe por vírgula)
                <input name="temas" defaultValue={musica.temas.join(", ")} placeholder="cruz, Espírito Santo, ceia" className={campo} />
              </label>
              <label className={`${rotulo} sm:col-span-6`}>
                Mapa da música (ordem tocada)
                <input name="mapa" defaultValue={musica.mapa ?? ""} placeholder="Intro · V1 · Pré · Refrão · V2 · Refrão 2x · Ponte · Final" className={campo} />
              </label>
              <label className={`${rotulo} sm:col-span-6`}>
                Notas para o VS / som
                <textarea name="notasVs" rows={2} defaultValue={musica.notasVs ?? ""} placeholder="Click 4 tempos antes. Pad no tom. VS entra no refrão." className={campo} />
              </label>
            </div>
            <div className="flex flex-col gap-2 border-t border-slate-100 pt-3">
              <p className="text-sm font-medium text-slate-700">Cifra tradicional (acordes em cima da letra)</p>
              <p className="text-xs text-slate-500">
                Cole a cifra como ela é tocada. O LouvorApp transpõe as linhas de acordes para o tom escolhido sem mexer na letra.
              </p>
              <label className={`${rotulo} max-w-48`}>
                Tom em que a cifra está escrita
                <input name="tomCifra" defaultValue={musica.tomCifra ?? musica.tomOriginal ?? ""} placeholder="ex.: G" className={campo} />
              </label>
              <textarea name="cifra" rows={14} defaultValue={musica.cifra ?? ""} spellCheck={false} className={area} placeholder={"G         D/F#\nPra onde iremos nós"} />
            </div>
          </FormularioAcao>
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium uppercase tracking-wide text-slate-500">Letra completa</h2>
        <FormularioAcao acao={salvarLetra.bind(null, ctx.igrejaSlug, musica.id)} rotulo="Salvar letra" className="rounded-xl border border-slate-200 bg-white p-4">
          <textarea name="letra" rows={14} defaultValue={musica.letra ?? ""} className={campo} placeholder="Cole aqui a letra completa" />
        </FormularioAcao>
      </section>

      {repertorio && (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-medium uppercase tracking-wide text-slate-500">Partes em graus</h2>
          <p className="text-xs text-slate-500">
            Uma parte por trecho (Verso, Refrão…). Linhas que começam com “|” viram acordes no tom escolhido.
          </p>
          {musica.partes.map((parte) => (
            <div key={parte.id} className="rounded-xl border border-slate-200 bg-white p-4">
              <FormularioAcao acao={gravarParte.bind(null, ctx.igrejaSlug, musica.id, parte.id)} rotulo="Salvar parte">
                <input name="titulo" required defaultValue={parte.titulo} aria-label="Nome da parte" className={campo} />
                <textarea name="conteudo" rows={Math.max(3, parte.conteudo.split("\n").length + 1)} defaultValue={parte.conteudo} spellCheck={false} aria-label="Graus" className={area} />
              </FormularioAcao>
              <form action={apagarParte.bind(null, ctx.igrejaSlug, musica.id, parte.id)} className="mt-2 flex justify-end">
                <button className="text-sm text-red-700 underline">Remover esta parte</button>
              </form>
            </div>
          ))}
          <FormularioAcao acao={novaParte.bind(null, ctx.igrejaSlug, musica.id)} rotulo="Adicionar parte" className="rounded-xl border border-dashed border-indigo-300 p-4">
            <input name="titulo" required placeholder="Nome da parte (ex.: Refrão)" className={campo} />
            <textarea name="conteudo" rows={3} spellCheck={false} placeholder="| 1 - 5/3 | 6 - 4 |(2x)" className={area} />
          </FormularioAcao>
        </section>
      )}
    </main>
  );
}
