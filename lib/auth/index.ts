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
  linkMagicoLocal: boolean;
  google?: { clientId: string; clientSecret: string };
};

export function googleVerificaEndereco(
  email: string | undefined,
  verificado: boolean | undefined,
  dominio: unknown,
) {
  if (!email || !verificado) return false;
  const dominioDoEmail = email.slice(email.lastIndexOf("@") + 1).toLowerCase();
  return email.includes("@") && (
    dominioDoEmail === "gmail.com" ||
    (typeof dominio === "string" && dominioDoEmail === dominio.toLowerCase())
  );
}

export function criarAuth(db: Db, config: ConfigAuth) {
  return betterAuth({
    appName: "LouvorApp",
    secret: config.secret,
    baseURL: config.baseURL,
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: { user, session, account, verification },
    }),
    emailAndPassword: { enabled: false },
    onAPIError: { errorURL: new URL("/entrar", config.baseURL).toString() },
    user: {
      validateUserInfo: ({ user, source }) => {
        if (source.oauth?.providerId !== "google") return;
        if (!googleVerificaEndereco(user.email, user.emailVerified, source.oauth.profile?.hd)) {
          return { error: "google_email_invalido" };
        }
      },
    },
    socialProviders: config.google
      ? { google: { ...config.google, disableSignUp: true } }
      : undefined,
    plugins: [
      ...(config.linkMagicoLocal
        ? [magicLink({
            disableSignUp: true,
            expiresIn: 60 * 15,
            sendMagicLink: async ({ email, url }) => {
              await enviarEmail("console", {
                para: email,
                assunto: "Seu link de acesso ao LouvorApp",
                texto: `Olá! Use este link para entrar no LouvorApp (vale por 15 minutos):\n\n${url}\n\nSe não foi você que pediu, ignore este e-mail.`,
              });
            },
          })]
        : []),
      // Precisa ser o último: grava os cookies de sessão em Server Actions.
      nextCookies(),
    ],
  });
}

export type Auth = ReturnType<typeof criarAuth>;
