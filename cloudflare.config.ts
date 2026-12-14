import { bindings, defineConfig, defineWorker } from "cf/config";

const googleClientId = process.env.GOOGLE_CLIENT_ID;

// Configuração do Worker na Cloudflare (substitui o wrangler.jsonc).
// Valores que mudam por máquina ficam em variáveis de ambiente / .env.local,
// nunca no Git. Passo a passo em docs/15-configuracao-e-deploy.md.

export default defineConfig(({ mode }) => ({
  worker: defineWorker({
    name: "tomguia",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-14",
    // postgres.js e Better Auth usam APIs do Node (net, crypto).
    compatibilityFlags: ["nodejs_compat"],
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
    },
  }),
}));
