// Isolamento entre igrejas (ADR-0004).
//
// Regra: nenhuma consulta de domínio roda sem um ContextoIgreja.
// 1. Camada de código: as funções de lib/db/*.ts recebem o contexto e filtram por igreja_id.
// 2. Camada do banco: dentro da mesma transação, informamos ao Postgres quem é o
//    usuário e qual a igreja (set_config ... true = vale só nesta transação). As
//    políticas RLS (drizzle/0001_rls.sql) recusam linhas de outras igrejas mesmo
//    que o código erre o filtro.

import { and, eq, sql } from "drizzle-orm";
import type { Db } from "./conexao";
import { igrejas, membros, type Papel } from "./schema";

export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

export type ContextoIgreja = {
  igrejaId: string;
  igrejaSlug: string;
  igrejaNome: string;
  usuarioId: string;
  papel: Papel;
};

/** Executa fn numa transação em que o banco só enxerga dados da igreja do contexto. */
export async function naIgreja<T>(db: Db, ctx: ContextoIgreja, fn: (tx: Tx) => Promise<T>): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.execute(
      sql`select set_config('app.usuario_id', ${ctx.usuarioId}, true), set_config('app.igreja_id', ${ctx.igrejaId}, true)`,
    );
    return fn(tx);
  });
}

/** Executa fn sabendo só o usuário (para descobrir de quais igrejas ele participa). */
export async function comoUsuario<T>(db: Db, usuarioId: string, fn: (tx: Tx) => Promise<T>): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select set_config('app.usuario_id', ${usuarioId}, true)`);
    return fn(tx);
  });
}

export type IgrejaDoUsuario = { id: string; slug: string; nome: string; papel: Papel };

export async function igrejasDoUsuario(db: Db, usuarioId: string): Promise<IgrejaDoUsuario[]> {
  return comoUsuario(db, usuarioId, (tx) =>
    tx
      .select({ id: igrejas.id, slug: igrejas.slug, nome: igrejas.nome, papel: membros.papel })
      .from(membros)
      .innerJoin(igrejas, eq(igrejas.id, membros.igrejaId))
      .where(eq(membros.usuarioId, usuarioId))
      .orderBy(igrejas.nome),
  );
}

/** Monta o contexto da igreja pelo slug da URL. Retorna null se o usuário não for membro. */
export async function contextoPorSlug(db: Db, usuarioId: string, slug: string): Promise<ContextoIgreja | null> {
  const [linha] = await comoUsuario(db, usuarioId, (tx) =>
    tx
      .select({ igrejaId: igrejas.id, igrejaNome: igrejas.nome, papel: membros.papel })
      .from(igrejas)
      .innerJoin(membros, and(eq(membros.igrejaId, igrejas.id), eq(membros.usuarioId, usuarioId)))
      .where(eq(igrejas.slug, slug))
      .limit(1),
  );
  if (!linha) return null;
  return { ...linha, igrejaSlug: slug, usuarioId };
}
