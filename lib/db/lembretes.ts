// Aparelhos que recebem avisos e lembretes já enviados. Aparelho é da conta (comoUsuario);
// lembrete é da igreja (naIgreja).

import { and, eq, sql } from "drizzle-orm";
import { esquemaAparelho, type DadosAparelho } from "../avisos/push";
import { ETAPAS, ETAPAS_ESCALA, MUSICAS_MINIMAS, somarDias } from "../dominio/lembrete";
import type { Db } from "./conexao";
import { comoUsuario, igrejasDoUsuario, naIgreja, type ContextoIgreja } from "./contexto";
import { proximasEscalas } from "./escalas";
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

export type Escalado = Candidato & { funcoes: string[]; aConfirmar: boolean };

type Linha = {
  igreja_id: string; igreja_slug: string; igreja_nome: string; usuario_id: string; papel: Papel;
  pessoa_id: string; culto_id: string; culto_nome: string; data: string; musicas: number;
};

const candidato = (l: Linha): Candidato => ({
  ctx: { igrejaId: l.igreja_id, igrejaSlug: l.igreja_slug, igrejaNome: l.igreja_nome, usuarioId: l.usuario_id, papel: l.papel },
  pessoaId: l.pessoa_id,
  cultoId: l.culto_id,
  nome: l.culto_nome,
  data: l.data,
  musicas: Number(l.musicas),
});

/** Líderes com aparelho ligado e culto próximo sem repertório, de todas as igrejas (tarefa diária). */
export async function candidatosALembrete(db: Db, hoje: string): Promise<Candidato[]> {
  const linhas = await db.execute<Linha>(
    sql`select *, culto_data::text as data from lembretes_candidatos(${hoje}::date, ${somarDias(hoje, ETAPAS[0])}::date, ${MUSICAS_MINIMAS}::int)`);
  return [...linhas].map(candidato);
}

/** Quem serve nos próximos cultos e tem aparelho ligado, de todas as igrejas (tarefa diária). */
export async function escaladosAAvisar(db: Db, hoje: string): Promise<Escalado[]> {
  // As funções vão como JSON: a conexão não lê os tipos de lista do Postgres (fetch_types: false).
  const linhas = await db.execute<Linha & { lista: string; a_confirmar: boolean }>(
    sql`select *, culto_data::text as data, to_json(funcoes)::text as lista from escalados_candidatos(${hoje}::date, ${somarDias(hoje, ETAPAS_ESCALA[0])}::date)`);
  return [...linhas].map((l) => ({ ...candidato(l), funcoes: JSON.parse(l.lista) as string[], aConfirmar: l.a_confirmar }));
}

/** O próximo culto em que a pessoa serve, em qualquer igreja dela (para o aviso de boas-vindas). */
export async function proximaEscalaDoUsuario(db: Db, usuarioId: string, hoje: string): Promise<Escalado | null> {
  const minhas: Escalado[] = [];
  for (const i of await igrejasDoUsuario(db, usuarioId)) {
    const ctx = { igrejaId: i.id, igrejaSlug: i.slug, igrejaNome: i.nome, usuarioId, papel: i.papel };
    for (const c of await proximasEscalas(db, ctx, hoje, 30)) {
      const eu = c.escala.filter((e) => e.minha && e.status !== "recusado");
      if (eu.length === 0 || c.encerrado) continue;
      minhas.push({
        ctx, pessoaId: eu[0].pessoaId, cultoId: c.id, nome: c.nome, data: c.data, musicas: c.musicas,
        funcoes: eu.map((e) => e.funcao), aConfirmar: eu.some((e) => e.status === "pendente"),
      });
      break;
    }
  }
  return minhas.sort((a, b) => a.data.localeCompare(b.data))[0] ?? null;
}

export type Chave = { cultoId: string; pessoaId: string; tipo: "musicas" | "escala"; etapa: number };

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
      eq(lembretes.tipo, l.tipo),
      eq(lembretes.etapa, l.etapa),
    )));
}
