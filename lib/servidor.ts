// Ponto único de acesso a banco, login e contexto da igreja no servidor
// (Server Components, Server Actions e Route Handlers). Só roda na Cloudflare
// (dev e produção), porque lê os bindings de "cloudflare:workers".

import { env } from "cloudflare:workers";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { criarAuth } from "./auth";
import { lerChaves } from "./avisos/push";
import { criarDb } from "./db/conexao";
import { contextoPorSlug, type ContextoIgreja } from "./db/contexto";

type Variaveis = {
  HYPERDRIVE: { connectionString: string };
  BETTER_AUTH_SECRET: string;
  BETTER_AUTH_URL: string;
  EMAIL_MODO?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  YOUTUBE_API_KEY?: string;
  AVISOS_CHAVES?: string;
};

const vars = env as unknown as Variaveis;

const vinculoGoogle = () =>
  vars.GOOGLE_CLIENT_ID && vars.GOOGLE_CLIENT_SECRET
    ? { clientId: vars.GOOGLE_CLIENT_ID, clientSecret: vars.GOOGLE_CLIENT_SECRET }
    : undefined;

const linkMagicoLocal = () =>
  process.env.NODE_ENV === "development" &&
  vars.EMAIL_MODO === "console" &&
  ["localhost", "127.0.0.1", "[::1]"].includes(new URL(vars.BETTER_AUTH_URL).hostname);

export function metodosDeEntrada() {
  return { google: Boolean(vinculoGoogle()), linkMagico: linkMagicoLocal() };
}

/** Endereço público do app (para links mandados à equipe). */
export const urlPublica = () => vars.BETTER_AUTH_URL.replace(/\/$/, "");

/** Um cliente de banco por requisição (o Hyperdrive mantém o pool de verdade). */
export const obterDb = cache(() => criarDb(vars.HYPERDRIVE.connectionString));

export const obterAuth = cache(() =>
  criarAuth(obterDb(), {
    secret: vars.BETTER_AUTH_SECRET,
    baseURL: vars.BETTER_AUTH_URL,
    linkMagicoLocal: linkMagicoLocal(),
    google: vinculoGoogle(),
  }),
);

/**
 * Só lê a sessão. Ao montar uma página não dá para gravar cookie: renovar aqui estenderia a
 * sessão no banco e deixaria o cookie do aparelho vencer. Quem renova é app/_ui/manter-sessao.tsx.
 */
export const obterSessao = cache(async () => {
  return obterAuth().api.getSession({ headers: await headers(), query: { disableRefresh: true } });
});

/** Exige usuário logado; senão manda para /entrar. */
export async function exigirUsuario() {
  const sessao = await obterSessao();
  if (!sessao) redirect("/entrar");
  return sessao.user;
}

/** Exige que o usuário logado seja membro da igreja do slug; senão 404 (não revela se a igreja existe). */
export const exigirContexto = cache(async (slug: string): Promise<ContextoIgreja> => {
  const usuario = await exigirUsuario();
  const ctx = await contextoPorSlug(obterDb(), usuario.id, slug);
  if (!ctx) notFound();
  return ctx;
});

/** Chave da YouTube Data API (segredo do Worker); sem ela, o app usa só o link de busca. */
export const chaveYoutube = () => vars.YOUTUBE_API_KEY || undefined;

/** Chaves dos avisos no celular (segredo do Worker, `npm run avisos:chaves`); null = avisos desligados. */
export const chavesAvisos = () => lerChaves(vars.AVISOS_CHAVES, urlPublica());
