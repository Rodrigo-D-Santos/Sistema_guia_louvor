import { sql } from "drizzle-orm";
import type { Db } from "./conexao";

/**
 * Consulta leve que mantém o projeto do Supabase ativo: no plano grátis ele é pausado quando
 * passa uma semana com pouco uso, e o app sai do ar. Só lê e não expõe dado de igreja
 * nenhuma: sem contexto, o RLS esconde todas as linhas e a contagem é zero.
 */
export async function manterBancoAtivo(db: Db): Promise<number> {
  const [linha] = await db.execute<{ visiveis: number }>(sql`select count(*)::int as visiveis from igrejas`);
  return linha.visiveis;
}
