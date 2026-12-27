// Aparelhos que recebem avisos e lembretes já enviados. Aparelho é da conta (comoUsuario);
// lembrete é da igreja (naIgreja).

import { and, eq, sql } from "drizzle-orm";
import { esquemaAparelho, type DadosAparelho } from "../avisos/push";
import { ETAPAS, MUSICAS_MINIMAS, somarDias } from "../dominio/lembrete";
import type { Db } from "./conexao";
import { comoUsuario, naIgreja, type ContextoIgreja } from "./contexto";
import { aparelhos, lembretes, type Papel } from "./schema";

export async function registrarAparelho(db: Db, usuarioId: string, entrada: DadosAparelho): Promise<DadosAparelho> {
  const a = esquemaAparelho.parse(entrada);
  await comoUsuario(db, usuarioId, (tx) => tx.execute(sql`select registrar_aparelho(${a.endpoint}, ${a.p256dh}, ${a.auth})`));
  return a;
}

export async function aparelhosDoUsuario(db: Db, usuarioId: string): Promise<DadosAparelho[]> {
  return comoUsuario(db, usuarioId, (tx) =>
    tx.select({ endpoint: aparelhos.endpoint, p256dh: aparelhos.p256dh, auth: aparelhos.auth }).from(aparelhos)
      .where(eq(aparelhos.usuarioId, usuarioId)));
}

export async function esquecerAparelho(db: Db, usuarioId: string, endpoint: string): Promise<void> {
  await comoUsuario(db, usuarioId, (tx) =>
    tx.delete(aparelhos).where(and(eq(aparelhos.usuarioId, usuarioId), eq(aparelhos.endpoint, endpoint))));
}

export type Candidato = {
  ctx: ContextoIgreja;
  pessoaId: string;
  cultoId: string;
  nome: string;
  data: string;
  musicas: number;
};

/** Líderes com aparelho ligado e culto próximo sem repertório, de todas as igrejas (tarefa diária). */
export async function candidatosALembrete(db: Db, hoje: string): Promise<Candidato[]> {
  const linhas = await db.execute<{
    igreja_id: string; igreja_slug: string; igreja_nome: string; usuario_id: string; papel: Papel;
    pessoa_id: string; culto_id: string; culto_nome: string; data: string; musicas: number;
  }>(sql`select *, culto_data::text as data from lembretes_candidatos(${hoje}::date, ${somarDias(hoje, ETAPAS[0])}::date, ${MUSICAS_MINIMAS}::int)`);
  return [...linhas].map((l) => ({
    ctx: { igrejaId: l.igreja_id, igrejaSlug: l.igreja_slug, igrejaNome: l.igreja_nome, usuarioId: l.usuario_id, papel: l.papel },
    pessoaId: l.pessoa_id,
    cultoId: l.culto_id,
    nome: l.culto_nome,
    data: l.data,
    musicas: Number(l.musicas),
  }));
}

type Chave = { cultoId: string; pessoaId: string; etapa: number };

/** Marca a etapa como enviada; false se já estava (a tarefa pode rodar duas vezes sem repetir aviso). */
export async function reservarLembrete(db: Db, ctx: ContextoIgreja, l: Chave): Promise<boolean> {
  const novas = await naIgreja(db, ctx, (tx) =>
    tx.insert(lembretes).values({ igrejaId: ctx.igrejaId, ...l }).onConflictDoNothing().returning({ id: lembretes.id }));
  return novas.length > 0;
}

/** Nenhum aparelho recebeu: libera a etapa para tentar de novo na próxima rodada. */
export async function liberarLembrete(db: Db, ctx: ContextoIgreja, l: Chave): Promise<void> {
  await naIgreja(db, ctx, (tx) =>
    tx.delete(lembretes).where(and(
      eq(lembretes.igrejaId, ctx.igrejaId),
      eq(lembretes.cultoId, l.cultoId),
      eq(lembretes.pessoaId, l.pessoaId),
      eq(lembretes.etapa, l.etapa),
    )));
}
