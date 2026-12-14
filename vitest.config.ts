import { config } from "dotenv";
import { defineConfig } from "vitest/config";

const lidos = config({ path: [".env.local", ".env"], quiet: true }).parsed ?? {};

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
    env: lidos,
    // Os testes de banco compartilham um banco descartável: rodar em sequência.
    fileParallelism: false,
  },
});
