// Login com Better Auth (ADR-0003). Usuários e sessões ficam no nosso banco.
//
// - Entrada por link mágico enviado por e-mail (sem senha para esquecer).
// - Cadastro aberto está DESLIGADO: só entra quem já existe na tabela "user"
//   (criado pelo seed ou, a partir da Entrega 1, por convite).
// - Google entra quando GOOGLE_CLIENT_ID/SECRET estiverem configurados.

import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { magicLink } from "better-auth/plugins/magic-link";
import type { Db } from "../db/conexao";
import { account, session, user, verification } from "../db/schema";
import { enviarEmail } from "./email";

export type ConfigAuth = {
  secret: string;
  baseURL: string;
  modoEmail: string;
  google?: { clientId: string; clientSecret: string };
};

export function criarAuth(db: Db, config: ConfigAuth) {
  return betterAuth({
    appName: "TomGuia",
    secret: config.secret,
    baseURL: config.baseURL,
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: { user, session, account, verification },
    }),
    emailAndPassword: { enabled: false },
    socialProviders: config.google
      ? { google: { ...config.google, disableSignUp: true } }
      : undefined,
    plugins: [
      magicLink({
        disableSignUp: true,
        expiresIn: 60 * 15,
        sendMagicLink: async ({ email, url }) => {
          await enviarEmail(config.modoEmail, {
            para: email,
            assunto: "Seu link de acesso ao TomGuia",
            texto: `Olá! Use este link para entrar no TomGuia (vale por 15 minutos):\n\n${url}\n\nSe não foi você que pediu, ignore este e-mail.`,
          });
        },
      }),
      // Precisa ser o último: grava os cookies de sessão em Server Actions.
      nextCookies(),
    ],
  });
}

export type Auth = ReturnType<typeof criarAuth>;
