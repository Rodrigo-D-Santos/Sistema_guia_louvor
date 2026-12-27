import { bindings, defineConfig, defineWorker, triggers } from "cf/config";

// ID público do cliente OAuth do Google (projeto "LouvorApp" no Google Cloud).
// Não é segredo: aparece no navegador durante o login. A chave secreta fica
// só no Worker (GOOGLE_CLIENT_SECRET), nunca no Git.
const GOOGLE_CLIENT_ID_PRODUCAO = "165745140304-m8i8fs42v0m0c8qp2vu9ogvb6o23lkut.apps.googleusercontent.com";

// Configuração do Worker na Cloudflare (substitui o wrangler.jsonc).
// Valores que mudam por máquina ficam em variáveis de ambiente / .env.local,
// nunca no Git. Passo a passo em docs/15-configuracao-e-deploy.md.

export default defineConfig(({ mode }) => {
  const googleClientId = process.env.GOOGLE_CLIENT_ID || (mode === "production" ? GOOGLE_CLIENT_ID_PRODUCAO : undefined);
  return {
  worker: defineWorker({
    name: "tomguia",
    entrypoint: "./worker/index.ts",
    compatibilityDate: "2026-12-14",
    // postgres.js e Better Auth usam APIs do Node (net, crypto).
    compatibilityFlags: ["nodejs_compat"],
    triggers: [
      // Consulta leve a cada 6 horas (UTC) para o Supabase gratuito não pausar por falta de uso.
      triggers.scheduled({ schedule: "17 */6 * * *" }),
      // Lembretes aos líderes às 9h de Brasília (12h UTC). Mudou aqui, mude em worker/index.ts.
      triggers.scheduled({ schedule: "0 12 * * *" }),
    ],
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      // Pool de conexões da Cloudflare até o Postgres (Supabase).
      HYPERDRIVE: bindings.hyperdrive({
        id: process.env.HYPERDRIVE_ID ?? "d38a7a343bb541e98f97040d79baf720",
        // Em desenvolvimento, conecta direto no Postgres local ou de teste.
        dev: { connectionString: process.env.DATABASE_URL_APP },
      }),
      BETTER_AUTH_SECRET: bindings.secret(),
      BETTER_AUTH_URL: bindings.text(process.env.BETTER_AUTH_URL ||
        (mode === "production" ? "https://tomguia.rodrigo10ieq.workers.dev" : "http://localhost:5173")),
      EMAIL_MODO: bindings.text(process.env.EMAIL_MODO ?? "console"),
      ...(googleClientId && {
        GOOGLE_CLIENT_ID: bindings.text(googleClientId),
        GOOGLE_CLIENT_SECRET: bindings.secret(),
      }),
      // Em produção o segredo já fica no Worker (npm run avisos:chaves), como a YOUTUBE_API_KEY, e
      // o deploy funciona sem ele. Aqui só para o .env.local chegar ao servidor de desenvolvimento.
      ...(mode !== "production" && process.env.AVISOS_CHAVES && { AVISOS_CHAVES: bindings.secret() }),
    },
  }),
  };
});
