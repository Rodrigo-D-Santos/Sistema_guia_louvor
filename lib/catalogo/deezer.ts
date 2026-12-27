// Catálogo público da Deezer (sem chave, gratuito): só metadados — nome, artista, capa,
// duração, BPM e o link da faixa. Letra e cifra NÃO vêm daqui (nem de outro site);
// a equipe cola o que usa, para uso interno (decisão do Rodrigo, 2026-12-15).

export type FaixaCatalogo = {
  id: string;
  titulo: string;
  versao: string | null;
  artista: string;
  album: string | null;
  capa: string | null;
  link: string;
  duracaoSeg: number | null;
  bpm: number | null;
};

const API = "https://api.deezer.com";

// Só aceitamos endereços dos domínios da Deezer: o que vem da API vira link e imagem na tela.
function seguro(url: unknown): string | null {
  if (typeof url !== "string") return null;
  try {
    const u = new URL(url);
    return u.protocol === "https:" && /(^|\.)(deezer\.com|dzcdn\.net)$/.test(u.hostname) ? u.toString() : null;
  } catch {
    return null;
  }
}

const texto = (v: unknown, max = 200) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);

/** Converte uma faixa da API da Deezer no formato do LouvorApp; null se faltar o essencial. */
export function mapearFaixa(bruto: unknown): FaixaCatalogo | null {
  if (!bruto || typeof bruto !== "object") return null;
  const f = bruto as Record<string, unknown>;
  const artista = (f.artist ?? {}) as Record<string, unknown>;
  const album = (f.album ?? {}) as Record<string, unknown>;
  const id = typeof f.id === "number" || typeof f.id === "string" ? String(f.id) : null;
  const titulo = texto(f.title_short) ?? texto(f.title);
  const nomeArtista = texto(artista.name);
  const link = seguro(f.link);
  if (!id || !/^\d+$/.test(id) || !titulo || !nomeArtista || !link) return null;
  const bpm = typeof f.bpm === "number" && f.bpm >= 20 && f.bpm <= 300 ? Math.round(f.bpm) : null;
  return {
    id,
    titulo,
    versao: texto(f.title_version),
    artista: nomeArtista,
    album: texto(album.title),
    capa: seguro(album.cover_medium) ?? seguro(album.cover),
    link,
    duracaoSeg: typeof f.duration === "number" && f.duration > 0 ? f.duration : null,
    bpm,
  };
}

async function pedir(caminho: string): Promise<unknown> {
  const resposta = await fetch(`${API}${caminho}`, {
    headers: { accept: "application/json" },
    signal: AbortSignal.timeout(6000),
  });
  if (!resposta.ok) throw new Error(`Catálogo indisponível (${resposta.status}).`);
  return resposta.json();
}

export async function buscarNoCatalogo(termo: string, limite = 15): Promise<FaixaCatalogo[]> {
  const q = termo.trim().slice(0, 100);
  if (q.length < 2) return [];
  const corpo = (await pedir(`/search?q=${encodeURIComponent(q)}&limit=${limite}`)) as { data?: unknown[] };
  return (corpo.data ?? []).map(mapearFaixa).filter((f): f is FaixaCatalogo => f !== null);
}

/** Busca a faixa pelo id no servidor: na importação nunca confiamos nos dados vindos do formulário. */
export async function obterFaixa(id: string): Promise<FaixaCatalogo | null> {
  if (!/^\d{1,20}$/.test(id)) return null;
  return mapearFaixa(await pedir(`/track/${id}`));
}

// "Em alta": playlist pública "Gospel Mais Tocadas" mantida pela Filtr Music Brasil na Deezer.
// Quem edita a lista são eles; aqui só lemos os metadados, como na busca.
const PLAYLIST_EM_ALTA = "4835783228";
const UMA_HORA = 60 * 60 * 1000;
let emAlta: { quando: number; faixas: FaixaCatalogo[] } | null = null;

/** Louvores em alta no Brasil. Guarda por uma hora na memória do Worker para não repetir a chamada. */
export async function listarEmAlta(agora = Date.now()): Promise<FaixaCatalogo[]> {
  if (emAlta && agora - emAlta.quando < UMA_HORA) return emAlta.faixas;
  const corpo = (await pedir(`/playlist/${PLAYLIST_EM_ALTA}/tracks?limit=100`)) as { data?: unknown[] };
  const faixas = (corpo.data ?? []).map(mapearFaixa).filter((f): f is FaixaCatalogo => f !== null);
  if (faixas.length === 0) throw new Error("Lista em alta vazia.");
  emAlta = { quando: agora, faixas };
  return faixas;
}
