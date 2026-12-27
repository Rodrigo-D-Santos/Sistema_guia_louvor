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
    // "Sublime - Ao Vivo" é a mesma música que "Sublime": a Deezer às vezes põe a versão no título.
    .replace(/(\s[-–]\s*(ao vivo|acustico|espontaneo|live|playback))+\s*$/g, " ")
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
/**
 * Mesma música: mesmo título normalizado e artistas compatíveis. A igreja costuma cantar uma só
 * versão, e o nome do artista varia entre fontes ("Gabriel Guedes" e "Gabriel Guedes de Almeida",
 * "Drops" e "Drops INA"): basta um nome conter o outro. Ficha sem artista casa com qualquer um.
 */
export function mesmaMusica(ficha: Nomeada, faixa: Nomeada): boolean {
  if (normalizarNome(ficha.titulo) !== normalizarNome(faixa.titulo)) return false;
  const a = normalizarNome(ficha.artista);
  const b = normalizarNome(faixa.artista);
  if (a === "" || a === b) return true;
  if (b === "") return false;
  const contem = (x: string, y: string) => ` ${x} `.includes(` ${y} `);
  return contem(a, b) || contem(b, a);
}

/** Entre várias fichas compatíveis, prefere a de artista idêntico. */
export function melhorFicha<T extends Nomeada>(fichas: T[], faixa: Nomeada): T | undefined {
  const candidatas = fichas.filter((f) => mesmaMusica(f, faixa));
  const b = normalizarNome(faixa.artista);
  return candidatas.find((f) => normalizarNome(f.artista) === b) ?? candidatas[0];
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
