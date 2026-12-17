// Pessoas da equipe (quem canta) e tons habituais por música (SPEC-0002).
// Toda função exige ContextoIgreja e filtra por igreja_id (além da RLS do banco).

import { and, asc, desc, eq, inArray, isNotNull, isNull, ne, or, sql } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "./conexao";
import { naIgreja, type ContextoIgreja, type Tx } from "./contexto";
import { cultoItens, cultos, pessoas, tonsPreferidos, type Pessoa } from "./schema";
import { tomOpcional } from "../dominio/culto";
import { exigirPermissao } from "../dominio/permissoes";
import { chaveTons, resumirTons, type TonsDaPessoa, type VezCantada } from "../dominio/tons-pessoa";

const nomePessoa = z.string().trim().min(1, "Informe o nome.").max(120);

/**
 * Quem tem acesso à igreja (exceto o papel "leitor") entra na lista de quem canta, ligado à
 * própria conta. Um nome já cadastrado à mão é reaproveitado e passa a apontar para a conta.
 */
export async function incluirMembros(tx: Tx, ctx: ContextoIgreja) {
  await tx.execute(sql`
    insert into pessoas (igreja_id, nome, usuario_id)
    select m.igreja_id, trim(u.name), u.id
      from membros m join "user" u on u.id = m.usuario_id
     where m.igreja_id = ${ctx.igrejaId} and m.papel <> 'leitor' and trim(coalesce(u.name, '')) <> ''
       and not exists (select 1 from pessoas p where p.igreja_id = m.igreja_id and p.usuario_id = m.usuario_id)
    on conflict (igreja_id, lower(nome)) do update
      set usuario_id = coalesce(pessoas.usuario_id, excluded.usuario_id)
      where pessoas.usuario_id is null`);
}

export async function listarPessoas(db: Db, ctx: ContextoIgreja): Promise<Pessoa[]> {
  exigirPermissao(ctx.papel, "ver_equipe");
  return naIgreja(db, ctx, async (tx) => {
    await incluirMembros(tx, ctx);
    return tx.select().from(pessoas)
      .where(and(eq(pessoas.igrejaId, ctx.igrejaId), eq(pessoas.ativo, true)))
      .orderBy(asc(pessoas.nome));
  });
}

/** Cadastra quem canta. Se o nome já existe na igreja (sem diferenciar maiúsculas), devolve o existente. */
export async function criarPessoa(db: Db, ctx: ContextoIgreja, nome: string): Promise<Pessoa> {
  exigirPermissao(ctx.papel, "montar_culto");
  const limpo = nomePessoa.parse(nome);
  return naIgreja(db, ctx, async (tx) => {
    const [existente] = await tx.select().from(pessoas)
      .where(and(eq(pessoas.igrejaId, ctx.igrejaId), sql`lower(${pessoas.nome}) = lower(${limpo})`));
    if (existente) {
      if (existente.ativo) return existente;
      const [reativada] = await tx.update(pessoas).set({ ativo: true })
        .where(and(eq(pessoas.igrejaId, ctx.igrejaId), eq(pessoas.id, existente.id))).returning();
      return reativada;
    }
    const [nova] = await tx.insert(pessoas).values({ igrejaId: ctx.igrejaId, nome: limpo }).returning();
    return nova;
  });
}

export async function pessoaDaIgreja(tx: Tx, ctx: ContextoIgreja, pessoaId: string): Promise<Pessoa | null> {
  const [pessoa] = await tx.select().from(pessoas)
    .where(and(eq(pessoas.igrejaId, ctx.igrejaId), eq(pessoas.id, pessoaId)));
  return pessoa ?? null;
}

/**
 * Histórico de tons de cada pessoa nas músicas pedidas, chaveado por chaveTons(pessoa, música).
 * Conta os itens ligados à pessoa e também os antigos, de texto livre, com o mesmo nome.
 * Cultos arquivados e o culto em edição (excetoCultoId) ficam de fora do histórico.
 */
export async function tonsDasPessoas(
  db: Db,
  ctx: ContextoIgreja,
  musicaIds: string[],
  excetoCultoId?: string,
): Promise<Map<string, TonsDaPessoa>> {
  exigirPermissao(ctx.papel, "ver_equipe");
  const resultado = new Map<string, TonsDaPessoa>();
  if (musicaIds.length === 0) return resultado;
  const { vezes, habituais } = await naIgreja(db, ctx, async (tx) => {
    const vezes = await tx
      // O tom que vale para o histórico é o tocado (culto encerrado); senão, o planejado.
      .select({ pessoaId: pessoas.id, musicaId: cultoItens.musicaId, tom: sql<string>`coalesce(${cultoItens.tomExecutado}, ${cultoItens.tom})`, data: cultos.data, culto: cultos.nome })
      .from(cultoItens)
      .innerJoin(cultos, and(eq(cultos.igrejaId, cultoItens.igrejaId), eq(cultos.id, cultoItens.cultoId)))
      .innerJoin(pessoas, and(
        eq(pessoas.igrejaId, cultoItens.igrejaId),
        or(
          eq(cultoItens.pessoaId, pessoas.id),
          and(isNull(cultoItens.pessoaId), sql`lower(trim(${cultoItens.cantor})) = lower(${pessoas.nome})`),
        ),
      ))
      .where(and(
        eq(cultoItens.igrejaId, ctx.igrejaId),
        inArray(cultoItens.musicaId, musicaIds),
        isNotNull(cultoItens.tom),
        isNull(cultos.arquivadoEm),
        excetoCultoId ? ne(cultos.id, excetoCultoId) : undefined,
      ))
      .orderBy(desc(cultos.data));
    const habituais = await tx.select().from(tonsPreferidos)
      .where(and(eq(tonsPreferidos.igrejaId, ctx.igrejaId), inArray(tonsPreferidos.musicaId, musicaIds)));
    return { vezes, habituais };
  });

  const porChave = new Map<string, VezCantada[]>();
  for (const v of vezes) {
    const chave = chaveTons(v.pessoaId, v.musicaId!);
    porChave.set(chave, [...(porChave.get(chave) ?? []), { tom: v.tom!, data: v.data, culto: v.culto }]);
  }
  const habitualPorChave = new Map(habituais.map((h) => [chaveTons(h.pessoaId, h.musicaId), h]));
  for (const chave of new Set([...porChave.keys(), ...habitualPorChave.keys()])) {
    const h = habitualPorChave.get(chave);
    resultado.set(chave, resumirTons(h?.tom ?? null, h?.tomAnterior ?? null, porChave.get(chave) ?? []));
  }
  return resultado;
}

export async function obterTomHabitual(tx: Tx, ctx: ContextoIgreja, pessoaId: string, musicaId: string) {
  const [h] = await tx.select().from(tonsPreferidos).where(and(
    eq(tonsPreferidos.igrejaId, ctx.igrejaId),
    eq(tonsPreferidos.pessoaId, pessoaId),
    eq(tonsPreferidos.musicaId, musicaId),
  ));
  return h ?? null;
}

/** Grava o tom habitual dentro de uma transação já aberta, guardando o anterior quando muda. */
export async function gravarTomHabitual(tx: Tx, ctx: ContextoIgreja, pessoaId: string, musicaId: string, tom: string) {
  const atual = await obterTomHabitual(tx, ctx, pessoaId, musicaId);
  if (atual?.tom === tom) return atual;
  const [gravado] = await tx.insert(tonsPreferidos)
    .values({ igrejaId: ctx.igrejaId, pessoaId, musicaId, tom, tomAnterior: null, atualizadoPor: ctx.usuarioId })
    .onConflictDoUpdate({
      target: [tonsPreferidos.igrejaId, tonsPreferidos.pessoaId, tonsPreferidos.musicaId],
      set: { tom, tomAnterior: atual?.tom ?? null, atualizadoEm: new Date(), atualizadoPor: ctx.usuarioId },
    })
    .returning();
  return gravado;
}

/** Mudança explícita do tom habitual de uma pessoa numa música. */
export async function definirTomHabitual(db: Db, ctx: ContextoIgreja, pessoaId: string, musicaId: string, tom: string) {
  exigirPermissao(ctx.papel, "editar_tom_item");
  const valido = tomOpcional.parse(tom);
  if (!valido) throw new Error("Informe o tom.");
  return naIgreja(db, ctx, async (tx) => {
    if (!(await pessoaDaIgreja(tx, ctx, pessoaId))) throw new Error("Pessoa não encontrada.");
    return gravarTomHabitual(tx, ctx, pessoaId, musicaId, valido);
  });
}
