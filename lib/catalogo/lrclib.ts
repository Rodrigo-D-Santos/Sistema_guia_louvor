// LRCLIB (lrclib.net): base aberta e gratuita de letras, sem chave. As letras são enviadas
// pela comunidade, sem licença das editoras. Rodrigo aprovou em 2026-12-15 para uso interno
// da igreja (sem venda), desde que a letra fique marcada com a fonte e seja editável.
// Mesmo assim, nada daqui sai da igreja: a letra fica na ficha privada da igreja.

export type LetraEncontrada = {
  letra: string;
  /** true: casou pela gravação (título, artista, álbum e duração); false: só pelo título e artista. */
  exata: boolean;
};

const API = "https://lrclib.net/api";
const CABECALHOS = { accept: "application/json", "user-agent": "LouvorApp/0.1 (uso interno de igreja)" };
const MAX = 20_000;

const normalizar = (t: string | null | undefined) =>
  (t ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\(.*?\)|\[.*?\]/g, " ")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Só aceita texto de letra utilizável: string não vazia, sem marcação, com tamanho limitado. */
export function letraValida(bruto: unknown): string | null {
  if (!bruto || typeof bruto !== "object") return null;
  const r = bruto as Record<string, unknown>;
  if (r.instrumental === true || typeof r.plainLyrics !== "string") return null;
  const texto = r.plainLyrics.replace(/\r\n?/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  return texto.length >= 20 ? texto.slice(0, MAX) : null;
}

/** Entre os resultados da busca, o primeiro com o mesmo título (e artista, se houver). */
export function escolherResultado(resultados: unknown, titulo: string, artista: string | null): string | null {
  if (!Array.isArray(resultados)) return null;
  for (const r of resultados) {
    if (!r || typeof r !== "object") continue;
    const x = r as Record<string, unknown>;
    if (normalizar(x.trackName as string) !== normalizar(titulo)) continue;
    if (artista && normalizar(x.artistName as string) !== normalizar(artista)) continue;
    const letra = letraValida(x);
    if (letra) return letra;
  }
  return null;
}

async function pedir(caminho: string): Promise<{ ok: boolean; corpo: unknown }> {
  const r = await fetch(`${API}${caminho}`, { headers: CABECALHOS, signal: AbortSignal.timeout(5000) });
  if (r.status === 404) return { ok: false, corpo: null };
  if (!r.ok) throw new Error(`LRCLIB indisponível (${r.status}).`);
  return { ok: true, corpo: await r.json() };
}

/**
 * Procura a letra: primeiro pela gravação exata (quando há álbum e duração, vindos da Deezer),
 * depois pela busca com título e artista. null quando não acha ou o serviço falha:
 * a música entra no culto do mesmo jeito, só sem letra.
 */
export async function buscarLetra(faixa: {
  titulo: string;
  artista: string | null;
  album?: string | null;
  duracaoSeg?: number | null;
}): Promise<LetraEncontrada | null> {
  try {
    if (faixa.artista && faixa.album && faixa.duracaoSeg) {
      const q = new URLSearchParams({
        track_name: faixa.titulo,
        artist_name: faixa.artista,
        album_name: faixa.album,
        duration: String(Math.round(faixa.duracaoSeg)),
      });
      const exata = await pedir(`/get?${q}`);
      const letra = exata.ok ? letraValida(exata.corpo) : null;
      if (letra) return { letra, exata: true };
    }
    const q = new URLSearchParams({ track_name: faixa.titulo, ...(faixa.artista ? { artist_name: faixa.artista } : {}) });
    const busca = await pedir(`/search?${q}`);
    const letra = escolherResultado(busca.corpo, faixa.titulo, faixa.artista);
    return letra ? { letra, exata: false } : null;
  } catch {
    return null;
  }
}
