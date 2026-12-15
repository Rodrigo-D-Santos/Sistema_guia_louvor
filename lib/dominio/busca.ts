// Regras puras da busca de músicas na montagem do culto: comparar nomes sem acento
// e sem "(Ao Vivo)", e montar os links de busca dos sites de referência.
// Os links só abrem a busca do próprio site: nada é copiado deles (Cifra Club e Letras
// proíbem extração automática; Spotify e YouTube exigem chave ou conta para resolver a faixa).

/** Texto comparável: minúsculo, sem acento, sem trechos entre parênteses/colchetes. */
export function normalizarNome(texto: string | null | undefined): string {
  return (texto ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\(.*?\)|\[.*?\]/g, " ")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

type Nomeada = { titulo: string; artista: string | null };

/**
 * Mesma música da igreja que a faixa do catálogo: mesmo título (normalizado) e mesmo artista.
 * Se a ficha da igreja não tem artista, o título basta. Versões diferentes do mesmo título
 * com artistas diferentes NÃO são reaproveitadas (são gravações distintas).
 */
export function mesmaMusica(ficha: Nomeada, faixa: Nomeada): boolean {
  if (normalizarNome(ficha.titulo) !== normalizarNome(faixa.titulo)) return false;
  const a = normalizarNome(ficha.artista);
  return a === "" || a === normalizarNome(faixa.artista);
}

/** A ficha da igreja contém todas as palavras buscadas (no título ou no artista). */
export function combinaComBusca(ficha: Nomeada, termo: string): boolean {
  const palavras = normalizarNome(termo).split(" ").filter(Boolean);
  if (palavras.length === 0) return true;
  const alvo = `${normalizarNome(ficha.titulo)} ${normalizarNome(ficha.artista)}`;
  return palavras.every((p) => alvo.includes(p));
}

export type LinksDeBusca = { cifraClub: string; letras: string; youtube: string; spotify: string };

/** Links que abrem a busca de cada site já com título e artista da versão escolhida. */
export function linksDeBusca(titulo: string, artista: string | null): LinksDeBusca {
  const termo = `${titulo} ${artista ?? ""}`.replace(/\s+/g, " ").trim();
  const q = encodeURIComponent(termo);
  return {
    cifraClub: `https://www.cifraclub.com.br/?q=${q}`,
    letras: `https://www.letras.mus.br/?q=${q}`,
    youtube: `https://www.youtube.com/results?search_query=${q}`,
    spotify: `https://open.spotify.com/search/${q}`,
  };
}

export type FiltroUso = "todas" | "tocadas" | "nao-tocadas";

export function lerFiltroUso(v: string | undefined): FiltroUso {
  return v === "tocadas" || v === "nao-tocadas" ? v : "todas";
}
