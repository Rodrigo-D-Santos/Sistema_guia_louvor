// Cria o cliente Drizzle a partir de uma connection string.
// - Na Cloudflare: a string vem do binding Hyperdrive (lib/servidor.ts).
// - Em scripts e testes: vem de variável de ambiente.
// Não importa nada da Cloudflare, para poder ser usado em Node (testes, seed).

import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export type Db = PostgresJsDatabase<typeof schema>;

export function criarDb(connectionString: string): Db {
  const cliente = postgres(connectionString, {
    // Hyperdrive já faz o pool; poucas conexões por requisição bastam.
    max: 5,
    // Evita uma consulta extra de tipos a cada conexão.
    fetch_types: false,
  });
  return drizzle(cliente, { schema });
}

export { schema };
