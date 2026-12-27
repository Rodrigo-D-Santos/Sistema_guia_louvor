// Login com Better Auth (ADR-0003). Usuários e sessões ficam no nosso banco.
//
// - Entrada por link mágico enviado por e-mail (sem senha para esquecer).
// - Cadastro aberto está DESLIGADO: só entra quem já existe na tabela "user" ou quem
//   chega por um convite válido (o link /convite/... grava o código num cookie, e o
//   cadastro pelo Google só é aceito se esse convite existir e não tiver vencido).
// - Google entra quando GOOGLE_CLIENT_ID/SECRET estiverem configurados.

import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { magicLink } from "better-auth/plugins/magic-link";
import type { Db } from "../db/conexao";
import { verConvite } from "../db/convites";
import { codigoDoCookie } from "../dominio/convite";
import { account, session, user, verification } from "../db/schema";
import { enviarEmail } from "./email";

const UM_DIA = 60 * 60 * 24;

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
    // Entra uma vez e fica conectado: a sessão vale um ano e recomeça a contar quando o app é
    // aberto (app/_ui/manter-sessao.tsx, no máximo uma vez por dia). Para encerrar, use Sair.
    // Quem deixa de ser membro perde o acesso na hora: contextoPorSlug confere a cada página.
    session: { expiresIn: UM_DIA * 365, updateAge: UM_DIA },
    onAPIError: { errorURL: new URL("/entrar", config.baseURL).toString() },
    user: {
      validateUserInfo: async ({ user, source }, contexto) => {
        if (source.oauth?.providerId !== "google") return;
        if (!googleVerificaEndereco(user.email, user.emailVerified, source.oauth.profile?.hd)) {
          return { error: "google_email_invalido" };
        }
        if (source.action === "create-user") {
          const cabecalho = contexto?.headers?.get("cookie") ?? contexto?.request?.headers.get("cookie");
          const codigo = codigoDoCookie(cabecalho);
          if (!codigo || !(await verConvite(db, codigo))) return { error: "sem_convite" };
        }
      },
    },
    socialProviders: config.google
      ? { google: { ...config.google } }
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
