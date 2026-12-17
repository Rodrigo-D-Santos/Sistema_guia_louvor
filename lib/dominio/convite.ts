// Convite para entrar na equipe (RF-63): código do link, hash guardado no banco e rótulos.

import type { Papel } from "../db/schema";

export const NOME_COOKIE_CONVITE = "louvor_convite";
export const DIAS_VALIDADE_CONVITE = 14;

export const ROTULO_PAPEL: Record<Papel, string> = {
  administrador: "Administrador",
  lider: "Líder",
  musico: "Músico",
  cantor: "Cantor",
  leitor: "Só leitura",
};

/** O que cada papel pode fazer, em uma linha, para quem convida escolher. */
export const RESUMO_PAPEL: Record<Papel, string> = {
  administrador: "tudo, inclusive convidar pessoas",
  lider: "monta cultos e escalas, edita músicas",
  musico: "edita músicas, graus e tons",
  cantor: "edita letras e tons",
  leitor: "só vê cultos e escalas",
};

const FORMATO_CODIGO = /^[A-Za-z0-9_-]{32}$/;

/** Código aleatório do link (24 bytes em base64url = 32 caracteres). */
export function gerarCodigoConvite(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export const codigoConviteValido = (codigo: string) => FORMATO_CODIGO.test(codigo);

/** SHA-256 em hexadecimal: o banco guarda só isto, nunca o código do link. */
export async function hashCodigoConvite(codigo: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(codigo));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Lê o código do convite do cabeçalho Cookie (usado no cadastro pelo Google). */
export function codigoDoCookie(cabecalho: string | null | undefined): string | null {
  if (!cabecalho) return null;
  for (const parte of cabecalho.split(";")) {
    const [nome, ...resto] = parte.trim().split("=");
    if (nome === NOME_COOKIE_CONVITE) {
      const valor = decodeURIComponent(resto.join("="));
      return codigoConviteValido(valor) ? valor : null;
    }
  }
  return null;
}
