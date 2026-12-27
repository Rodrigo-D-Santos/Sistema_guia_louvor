// Escala do louvor: funções de cada pessoa e quem serve em cada culto.
// Toda função exige ContextoIgreja e filtra por igreja_id (além da RLS do banco).

import { and, asc, eq, gte, inArray, isNull, lte, max, sql } from "drizzle-orm";
import type { Db } from "./conexao";
import { naIgreja, type ContextoIgreja } from "./contexto";
import { NaoEncontrado } from "./cultos";
import { incluirMembros, pessoaDaIgreja } from "./pessoas";
import { cultos, escalas, indisponibilidades, lembretes, pessoas, type Pessoa } from "./schema";
import { funcao, listaDeFuncoes, periodoIndisponivel, type StatusEscala } from "../dominio/escala";
import { exigirPermissao, pode, SemPermissao } from "../dominio/permissoes";

export type ItemEscala = {
  id: string;
  cultoId: string;
  pessoaId: string;
  nome: string;
  funcao: string;
  status: StatusEscala;
  minha: boolean;
  /** A pessoa marcou que não pode no dia deste culto. */
  indisponivel: boolean;
};

export type CultoComEscala = { id: string; data: string; nome: string; ocasiao: string | null;
  responsavelId: string | null;
  encerrado: boolean;
  /** Músicas já escolhidas (a ordem do culto; sem ela, as cifras do documento). */
  musicas: number;
  /** Último lembrete enviado ao líder para escolher as músicas. */
  lembradoEm: Date | null;
  escala: ItemEscala[];
};

/** A pessoa da equipe ligada à conta de quem está usando (null para leitor sem cadastro). */
export async function minhaPessoa(db: Db, ctx: ContextoIgreja): Promise<Pessoa | null> {
  exigirPermissao(ctx.papel, "ver_equipe");
  return naIgreja(db, ctx, async (tx) => {
    await incluirMembros(tx, ctx);
    const [p] = await tx.select().from(pessoas)
      .where(and(eq(pessoas.igrejaId, ctx.igrejaId), eq(pessoas.usuarioId, ctx.usuarioId), eq(pessoas.ativo, true)));
    return p ?? null;
  });
}

/** Marca o que a pessoa faz. A própria pessoa edita as suas; o líder edita as de qualquer um. */
export async function definirFuncoes(db: Db, ctx: ContextoIgreja, pessoaId: string, funcoes: string[]): Promise<Pessoa> {
  exigirPermissao(ctx.papel, "ver_equipe");
  const validas = listaDeFuncoes.parse(funcoes);
  return naIgreja(db, ctx, async (tx) => {
    const pessoa = await pessoaDaIgreja(tx, ctx, pessoaId);
    if (!pessoa) throw new NaoEncontrado("Pessoa");
    if (pessoa.usuarioId !== ctx.usuarioId && !pode(ctx.papel, "montar_escala")) throw new SemPermissao("montar_escala");
    const [atualizada] = await tx.update(pessoas).set({ funcoes: validas })
      .where(and(eq(pessoas.igrejaId, ctx.igrejaId), eq(pessoas.id, pessoaId))).returning();
    return atualizada;
  });
}

const colunasItem = (usuarioId: string) => ({
  id: escalas.id,
  cultoId: escalas.cultoId,
  pessoaId: escalas.pessoaId,
  nome: pessoas.nome,
  funcao: escalas.funcao,
  status: escalas.status,
  minha: sql<boolean>`coalesce(${pessoas.usuarioId} = ${usuarioId}, false)`,
  indisponivel: sql<boolean>`exists (
    select 1 from indisponibilidades i
      join cultos c on c.igreja_id = i.igreja_id and c.id = ${escalas.cultoId}
     where i.igreja_id = ${escalas.igrejaId} and i.pessoa_id = ${escalas.pessoaId}
       and c.data between i.inicio and i.fim)`,
});

export async function escalaDoCulto(db: Db, ctx: ContextoIgreja, cultoId: string): Promise<ItemEscala[]> {
  exigirPermissao(ctx.papel, "ver_equipe");
  return naIgreja(db, ctx, (tx) =>
    tx.select(colunasItem(ctx.usuarioId)).from(escalas)
      .innerJoin(pessoas, and(eq(pessoas.igrejaId, escalas.igrejaId), eq(pessoas.id, escalas.pessoaId)))
      .where(and(eq(escalas.igrejaId, ctx.igrejaId), eq(escalas.cultoId, cultoId)))
      .orderBy(asc(pessoas.nome)),
  );
}

/** Cultos a partir de uma data (até outra, se pedida), não arquivados, com a escala de cada um. */
export async function proximasEscalas(
  db: Db,
  ctx: ContextoIgreja,
  desde: string,
  limite = 12,
  ate?: string,
): Promise<CultoComEscala[]> {
  exigirPermissao(ctx.papel, "ver_equipe");
  return naIgreja(db, ctx, async (tx) => {
    const lista = await tx.select({
      id: cultos.id,
      data: cultos.data,
      nome: cultos.nome,
      ocasiao: cultos.ocasiao,
      responsavelId: cultos.responsavelId,
      encerrado: sql<boolean>`${cultos.encerradoEm} is not null`,
      musicas: sql<number>`(select greatest(count(*) filter (where i.fonte = 'setlist'), count(*) filter (where i.fonte = 'cifra'))::int
        from culto_itens i where i.igreja_id = cultos.igreja_id and i.culto_id = cultos.id)`,
    }).from(cultos)
      .where(and(
        eq(cultos.igrejaId, ctx.igrejaId),
        gte(cultos.data, desde),
        ate ? lte(cultos.data, ate) : undefined,
        isNull(cultos.arquivadoEm),
      ))
      .orderBy(asc(cultos.data), asc(cultos.criadoEm))
      .limit(limite);
    if (lista.length === 0) return [];
    const itens = await tx.select(colunasItem(ctx.usuarioId)).from(escalas)
      .innerJoin(pessoas, and(eq(pessoas.igrejaId, escalas.igrejaId), eq(pessoas.id, escalas.pessoaId)))
      .where(and(eq(escalas.igrejaId, ctx.igrejaId), inArray(escalas.cultoId, lista.map((c) => c.id))));
    const enviados = await tx.select({ cultoId: lembretes.cultoId, em: max(lembretes.enviadoEm) }).from(lembretes)
      .where(and(eq(lembretes.igrejaId, ctx.igrejaId), eq(lembretes.tipo, "musicas"), inArray(lembretes.cultoId, lista.map((c) => c.id))))
      .groupBy(lembretes.cultoId);
    const lembrado = new Map(enviados.map((l) => [l.cultoId, l.em]));
    return lista.map((c) => ({
      ...c,
      musicas: Number(c.musicas),
      lembradoEm: lembrado.get(c.id) ?? null,
      escala: itens.filter((i) => i.cultoId === c.id),
    }));
  });
}

/** Quantos cultos cada pessoa já tem no mês da data (para repartir a escala). */
export async function vezesNoMes(db: Db, ctx: ContextoIgreja, data: string): Promise<Map<string, number>> {
  exigirPermissao(ctx.papel, "ver_equipe");
  const linhas = await naIgreja(db, ctx, (tx) =>
    tx.select({ pessoaId: escalas.pessoaId, vezes: sql<number>`count(distinct ${escalas.cultoId})::int` }).from(escalas)
      .innerJoin(cultos, and(eq(cultos.igrejaId, escalas.igrejaId), eq(cultos.id, escalas.cultoId)))
      .where(and(
        eq(escalas.igrejaId, ctx.igrejaId),
        isNull(cultos.arquivadoEm),
        sql`date_trunc('month', ${cultos.data}) = date_trunc('month', ${data}::date)`,
      ))
      .groupBy(escalas.pessoaId),
  );
  return new Map(linhas.map((l) => [l.pessoaId, l.vezes]));
}

export async function escalar(db: Db, ctx: ContextoIgreja, cultoId: string, pessoaId: string, f: string): Promise<void> {
  exigirPermissao(ctx.papel, "montar_escala");
  const valida = funcao.parse(f);
  await naIgreja(db, ctx, async (tx) => {
    const [culto] = await tx.select({ arquivadoEm: cultos.arquivadoEm }).from(cultos)
      .where(and(eq(cultos.igrejaId, ctx.igrejaId), eq(cultos.id, cultoId)));
    if (!culto || culto.arquivadoEm) throw new NaoEncontrado("Culto");
    if (!(await pessoaDaIgreja(tx, ctx, pessoaId))) throw new NaoEncontrado("Pessoa");
    await tx.insert(escalas)
      .values({ igrejaId: ctx.igrejaId, cultoId, pessoaId, funcao: valida, criadoPor: ctx.usuarioId })
      .onConflictDoNothing();
  });
}

export async function tirarDaEscala(db: Db, ctx: ContextoIgreja, escalaId: string): Promise<void> {
  exigirPermissao(ctx.papel, "montar_escala");
  await naIgreja(db, ctx, async (tx) => {
    const apagadas = await tx.delete(escalas)
      .where(and(eq(escalas.igrejaId, ctx.igrejaId), eq(escalas.id, escalaId))).returning({ id: escalas.id });
    if (apagadas.length === 0) throw new NaoEncontrado("Escala");
  });
}

/** Tira uma função inteira do culto (por exemplo, sem guitarra neste dia). */
export async function tirarFuncaoDaEscala(db: Db, ctx: ContextoIgreja, cultoId: string, f: string): Promise<void> {
  exigirPermissao(ctx.papel, "montar_escala");
  await naIgreja(db, ctx, (tx) =>
    tx.delete(escalas).where(and(eq(escalas.igrejaId, ctx.igrejaId), eq(escalas.cultoId, cultoId), eq(escalas.funcao, f))),
  );
}

/** A pessoa escalada confirma ou avisa que não pode. O líder também pode registrar a resposta. */
export async function responderEscala(db: Db, ctx: ContextoIgreja, escalaId: string, status: StatusEscala): Promise<void> {
  exigirPermissao(ctx.papel, "ver_equipe");
  await naIgreja(db, ctx, async (tx) => {
    const [item] = await tx.select({ usuarioId: pessoas.usuarioId }).from(escalas)
      .innerJoin(pessoas, and(eq(pessoas.igrejaId, escalas.igrejaId), eq(pessoas.id, escalas.pessoaId)))
      .where(and(eq(escalas.igrejaId, ctx.igrejaId), eq(escalas.id, escalaId)));
    if (!item) throw new NaoEncontrado("Escala");
    if (item.usuarioId !== ctx.usuarioId && !pode(ctx.papel, "montar_escala")) throw new SemPermissao("montar_escala");
    await tx.update(escalas).set({ status, respondidoEm: status === "pendente" ? null : new Date() })
      .where(and(eq(escalas.igrejaId, ctx.igrejaId), eq(escalas.id, escalaId)));
  });
}

export type Ausencia = { id: string; pessoaId: string; nome: string; inicio: string; fim: string; motivo: string | null };

/** Marca dias em que a pessoa não pode servir. A própria pessoa marca as suas; o líder marca de qualquer um. */
export async function marcarIndisponivel(
  db: Db,
  ctx: ContextoIgreja,
  pessoaId: string,
  dados: { inicio: string; fim?: string | null; motivo?: string | null },
): Promise<void> {
  exigirPermissao(ctx.papel, "ver_equipe");
  const p = periodoIndisponivel.parse({ inicio: dados.inicio, fim: dados.fim || dados.inicio, motivo: dados.motivo || null });
  await naIgreja(db, ctx, async (tx) => {
    const pessoa = await pessoaDaIgreja(tx, ctx, pessoaId);
    if (!pessoa) throw new NaoEncontrado("Pessoa");
    if (pessoa.usuarioId !== ctx.usuarioId && !pode(ctx.papel, "montar_escala")) throw new SemPermissao("montar_escala");
    await tx.insert(indisponibilidades).values({ igrejaId: ctx.igrejaId, pessoaId, ...p, criadoPor: ctx.usuarioId });
  });
}

export async function removerIndisponibilidade(db: Db, ctx: ContextoIgreja, id: string): Promise<void> {
  exigirPermissao(ctx.papel, "ver_equipe");
  await naIgreja(db, ctx, async (tx) => {
    const [linha] = await tx.select({ usuarioId: pessoas.usuarioId }).from(indisponibilidades)
      .innerJoin(pessoas, and(eq(pessoas.igrejaId, indisponibilidades.igrejaId), eq(pessoas.id, indisponibilidades.pessoaId)))
      .where(and(eq(indisponibilidades.igrejaId, ctx.igrejaId), eq(indisponibilidades.id, id)));
    if (!linha) throw new NaoEncontrado("Pessoa");
    if (linha.usuarioId !== ctx.usuarioId && !pode(ctx.papel, "montar_escala")) throw new SemPermissao("montar_escala");
    await tx.delete(indisponibilidades).where(and(eq(indisponibilidades.igrejaId, ctx.igrejaId), eq(indisponibilidades.id, id)));
  });
}

/** Ausências que tocam o período [desde, ate], de todos (ou de uma pessoa). */
export async function ausencias(db: Db, ctx: ContextoIgreja, desde: string, ate: string, pessoaId?: string): Promise<Ausencia[]> {
  exigirPermissao(ctx.papel, "ver_equipe");
  return naIgreja(db, ctx, (tx) =>
    tx.select({
      id: indisponibilidades.id,
      pessoaId: indisponibilidades.pessoaId,
      nome: pessoas.nome,
      inicio: indisponibilidades.inicio,
      fim: indisponibilidades.fim,
      motivo: indisponibilidades.motivo,
    }).from(indisponibilidades)
      .innerJoin(pessoas, and(eq(pessoas.igrejaId, indisponibilidades.igrejaId), eq(pessoas.id, indisponibilidades.pessoaId)))
      .where(and(
        eq(indisponibilidades.igrejaId, ctx.igrejaId),
        lte(indisponibilidades.inicio, ate),
        gte(indisponibilidades.fim, desde),
        pessoaId ? eq(indisponibilidades.pessoaId, pessoaId) : undefined,
      ))
      .orderBy(asc(indisponibilidades.inicio), asc(pessoas.nome)),
  );
}
