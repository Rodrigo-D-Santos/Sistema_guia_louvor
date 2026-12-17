// Convites para entrar na equipe (RF-63). Criar, listar e cancelar exigem "administrar"
// e rodam no contexto da igreja. Ver e aceitar um convite usam as funções do banco
// convite_valido/aceitar_convite (0011), porque quem abre o link ainda não é membro.

import { and, desc, eq, gt, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import {
  codigoConviteValido,
  DIAS_VALIDADE_CONVITE,
  gerarCodigoConvite,
  hashCodigoConvite,
} from "../dominio/convite";
import { exigirPermissao } from "../dominio/permissoes";
import type { Db } from "./conexao";
import { naIgreja, comoUsuario, type ContextoIgreja } from "./contexto";
import { convites, papel, pessoas, type Papel } from "./schema";

const papelValido = z.enum(papel.enumValues);

export type ConvitePendente = { id: string; papel: Papel; pessoaNome: string | null; expiraEm: Date; criadoEm: Date };

/** Cria um convite e devolve o código do link (só aparece aqui; o banco guarda o hash). */
export async function criarConvite(
  db: Db,
  ctx: ContextoIgreja,
  dados: { papel: string; pessoaId?: string | null },
): Promise<string> {
  exigirPermissao(ctx.papel, "administrar");
  const p = papelValido.parse(dados.papel);
  const codigo = gerarCodigoConvite();
  const codigoHash = await hashCodigoConvite(codigo);
  await naIgreja(db, ctx, async (tx) => {
    let pessoaId: string | null = null;
    if (dados.pessoaId) {
      const [pessoa] = await tx.select({ id: pessoas.id, usuarioId: pessoas.usuarioId }).from(pessoas)
        .where(and(eq(pessoas.igrejaId, ctx.igrejaId), eq(pessoas.id, z.string().uuid().parse(dados.pessoaId))));
      if (!pessoa) throw new Error("Pessoa não encontrada.");
      if (pessoa.usuarioId) throw new Error("Esta pessoa já tem acesso ao app.");
      pessoaId = pessoa.id;
    }
    await tx.insert(convites).values({
      igrejaId: ctx.igrejaId,
      codigoHash,
      papel: p,
      pessoaId,
      criadoPor: ctx.usuarioId,
      expiraEm: new Date(Date.now() + DIAS_VALIDADE_CONVITE * 24 * 60 * 60 * 1000),
    });
  });
  return codigo;
}

export async function convitesPendentes(db: Db, ctx: ContextoIgreja): Promise<ConvitePendente[]> {
  exigirPermissao(ctx.papel, "administrar");
  return naIgreja(db, ctx, (tx) =>
    tx.select({ id: convites.id, papel: convites.papel, pessoaNome: pessoas.nome, expiraEm: convites.expiraEm, criadoEm: convites.criadoEm })
      .from(convites)
      .leftJoin(pessoas, and(eq(pessoas.igrejaId, convites.igrejaId), eq(pessoas.id, convites.pessoaId)))
      .where(and(eq(convites.igrejaId, ctx.igrejaId), isNull(convites.usadoEm), gt(convites.expiraEm, new Date())))
      .orderBy(desc(convites.criadoEm)),
  );
}

export async function cancelarConvite(db: Db, ctx: ContextoIgreja, id: string): Promise<void> {
  exigirPermissao(ctx.papel, "administrar");
  await naIgreja(db, ctx, (tx) =>
    tx.delete(convites).where(and(eq(convites.igrejaId, ctx.igrejaId), eq(convites.id, id), isNull(convites.usadoEm))),
  );
}

export type ConviteAberto = { igrejaNome: string; igrejaSlug: string; papel: Papel; pessoaNome: string | null };

/** Dados de um convite ainda válido, ou null (código errado, usado ou vencido). */
export async function verConvite(db: Db, codigo: string): Promise<ConviteAberto | null> {
  if (!codigoConviteValido(codigo)) return null;
  const hash = await hashCodigoConvite(codigo);
  const linhas = await db.execute<{ igreja_nome: string; igreja_slug: string; papel: Papel; pessoa_nome: string | null }>(
    sql`select * from convite_valido(${hash})`,
  );
  const l = linhas[0];
  return l ? { igrejaNome: l.igreja_nome, igrejaSlug: l.igreja_slug, papel: l.papel, pessoaNome: l.pessoa_nome } : null;
}

/** Aceita o convite para o usuário logado. Devolve o slug da igreja, ou null se não vale mais. */
export async function aceitarConvite(db: Db, usuarioId: string, codigo: string): Promise<string | null> {
  if (!codigoConviteValido(codigo)) return null;
  const hash = await hashCodigoConvite(codigo);
  const linhas = await comoUsuario(db, usuarioId, (tx) =>
    tx.execute<{ slug: string | null }>(sql`select aceitar_convite(${hash}) as slug`),
  );
  return linhas[0]?.slug ?? null;
}
