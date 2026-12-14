import { config } from "dotenv";

config({ path: [".env.local", ".env"], quiet: true });
import { defineConfig } from "drizzle-kit";

// Migrações rodam com o usuário DONO do banco (DATABASE_URL_ADMIN),
// nunca com o usuário da aplicação.
export default defineConfig({
  dialect: "postgresql",
  schema: "./lib/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url: process.env.DATABASE_URL_ADMIN ?? "" },
  strict: true,
  verbose: true,
});
