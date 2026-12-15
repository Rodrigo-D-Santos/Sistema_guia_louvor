/** Extrai apenas o endereço do player oficial, mesmo quando a entrada é um iframe completo. */
export function enderecoPlayerChordify(entrada: string): string | null {
  const texto = entrada.trim();
  const iframe = /^<iframe\b([^>]+)>\s*<\/iframe>$/i.exec(texto);
  const atributos = iframe?.[1];
  const endereco = atributos
    ? /\s+src\s*=\s*(?:"([^"]+)"|'([^']+)')/i.exec(atributos)
    : null;
  let url: URL;
  try {
    url = new URL(endereco ? (endereco[1] ?? endereco[2]) : texto);
  } catch {
    return null;
  }
  if (url.origin !== "https://chordify.net" || url.username || url.password) return null;
  if (!/^\/embed\/[a-z0-9_-]+(?:\/[a-z0-9_-]+)*\/?$/i.test(url.pathname)) return null;
  // O app monta seu próprio iframe. Descartamos parâmetros e atributos copiados.
  return url.origin + url.pathname;
}
