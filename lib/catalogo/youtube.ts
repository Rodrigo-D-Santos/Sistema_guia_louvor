// YouTube Data API v3 (gratuita, cota diária de 10.000 unidades; cada busca custa 100,
// ou seja, cerca de 100 buscas por dia). Só usada se o Worker tiver YOUTUBE_API_KEY.
// Guardamos apenas o link do vídeo; nada é baixado.

const ID_VIDEO = /^[A-Za-z0-9_-]{11}$/;

/** Link do primeiro vídeo de um resultado de search.list; null se o formato não for o esperado. */
export function linkDoPrimeiroVideo(corpo: unknown): string | null {
  const itens = (corpo as { items?: unknown[] } | null)?.items;
  if (!Array.isArray(itens)) return null;
  for (const item of itens) {
    const id = (item as { id?: { videoId?: unknown } })?.id?.videoId;
    if (typeof id === "string" && ID_VIDEO.test(id)) return `https://www.youtube.com/watch?v=${id}`;
  }
  return null;
}

/** Busca o vídeo da versão (título + artista). Sem chave ou com erro, devolve null. */
export async function buscarVideo(titulo: string, artista: string | null, chave: string | undefined): Promise<string | null> {
  if (!chave) return null;
  const q = new URLSearchParams({
    part: "snippet",
    type: "video",
    maxResults: "3",
    regionCode: "BR",
    q: `${titulo} ${artista ?? ""}`.trim().slice(0, 150),
    key: chave,
  });
  try {
    const r = await fetch(`https://www.googleapis.com/youtube/v3/search?${q}`, { signal: AbortSignal.timeout(5000) });
    if (!r.ok) return null;
    return linkDoPrimeiroVideo(await r.json());
  } catch {
    return null;
  }
}
