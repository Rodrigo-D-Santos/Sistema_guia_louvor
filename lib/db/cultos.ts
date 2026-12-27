// Repositório de cultos e histórico. Toda função exige ContextoIgreja e filtra por igreja_id
// (além da RLS do banco).

import { and, asc, desc, eq, inArray, isNotNull, isNull, sql } from "drizzle-orm";
import type { Db } from "./conexao";
import { naIgreja, type ContextoIgreja, type Tx } from "./contexto";
import type { DadosCatalogo } from "./musicas";
import { gravarTomHabitual, obterTomHabitual, pessoaDaIgreja } from "./pessoas";
import { cultoItens, cultos, escalas, musicas, musicaPartes, pessoas, type Culto, type CultoItem } from "./schema";
import {
  esquemaAjusteItem,
  esquemaItem,
  esquemaNovoCulto,
  type AjusteItem,
  type NovoCulto,
  type NovoItem,
} from "../dominio/culto";
import { melhorFicha } from "../dominio/busca";
import { nomePadraoCulto } from "../dominio/datas";
import { validarNovaMusica } from "../dominio/musica";
import { lideresDoCulto } from "../dominio/lembrete";
import { exigirPermissao, pode, SemPermissao } from "../dominio/permissoes";
import { tomOpcional } from "../dominio/culto";
import type { CultoHistorico } from "../dominio/sugestoes";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type CultoComItens = Culto & { itens: CultoItem[] };

/**
 * A lista "oficial" de um culto: o setlist escrito quando existe; senão, as cifras do documento.
 * Os dois registros continuam guardados; isto só decide o que mostrar primeiro.
 */
export function itensPrincipais(itens: CultoItem[]): CultoItem[] {
  const setlist = itens.filter((i) => i.fonte === "setlist");
  const escolhidos = setlist.length > 0 ? setlist : itens.filter((i) => i.fonte === "cifra");
  return [...escolhidos].sort((a, b) => a.posicao - b.posicao);
}

/** Cultos da igreja, do mais recente para o mais antigo, com os itens. */
export async function listarCultos(db: Db, ctx: ContextoIgreja, arquivados = false): Promise<CultoComItens[]> {
  exigirPermissao(ctx.papel, arquivados ? "montar_culto" : "ver_equipe");
  return naIgreja(db, ctx, async (tx) => {
    const lista = await tx
      .select()
      .from(cultos)
      .where(and(eq(cultos.igrejaId, ctx.igrejaId), arquivados ? isNotNull(cultos.arquivadoEm) : isNull(cultos.arquivadoEm)))
      .orderBy(desc(cultos.data), desc(cultos.criadoEm));
    if (lista.length === 0) return [];
    const itens = await tx
      .select()
      .from(cultoItens)
      .where(and(eq(cultoItens.igrejaId, ctx.igrejaId), inArray(cultoItens.cultoId, lista.map((c) => c.id))))
      .orderBy(asc(cultoItens.posicao));
    return lista.map((c) => ({ ...c, itens: itens.filter((i) => i.cultoId === c.id) }));
  });
}

/** Um culto da igreja com os itens; null se não existir nesta igreja. */
export async function obterCulto(db: Db, ctx: ContextoIgreja, id: string): Promise<CultoComItens | null> {
  if (!UUID.test(id)) return null;
  return naIgreja(db, ctx, async (tx) => {
    const [culto] = await tx
      .select()
      .from(cultos)
      .where(and(eq(cultos.igrejaId, ctx.igrejaId), eq(cultos.id, id)));
    if (!culto) return null;
    const itens = await tx
      .select()
      .from(cultoItens)
      .where(and(eq(cultoItens.igrejaId, ctx.igrejaId), eq(cultoItens.cultoId, id)))
      .orderBy(asc(cultoItens.fonte), asc(cultoItens.posicao));
    return { ...culto, itens };
  });
}

export type Uso = { cultoId: string; data: string; nome: string; ocasiao: string | null };

/** Material de palco apenas para as músicas que fazem parte da ordem do culto. */
export async function obterPalco(db: Db, ctx: ContextoIgreja, id: string) {
  exigirPermissao(ctx.papel, "ver_equipe");
  const culto = await obterCulto(db, ctx, id);
  if (!culto || culto.arquivadoEm) return null;

  const ordem = itensPrincipais(culto.itens);
  const ids = [...new Set(ordem.flatMap((item) => item.musicaId ? [item.musicaId] : []))];
  const material = ids.length === 0 ? [] : await naIgreja(db, ctx, (tx) =>
    tx.select({
      id: musicas.id,
      tomOriginal: musicas.tomOriginal,
      tomCifra: musicas.tomCifra,
      bpm: musicas.bpm,
      compasso: musicas.compasso,
      mapa: musicas.mapa,
      notasVs: musicas.notasVs,
      cifra: musicas.cifra,
      letra: musicas.letra,
      parte: { id: musicaPartes.id, titulo: musicaPartes.titulo, conteudo: musicaPartes.conteudo },
    }).from(musicas)
      .leftJoin(musicaPartes, and(eq(musicaPartes.igrejaId, ctx.igrejaId), eq(musicaPartes.musicaId, musicas.id)))
      .where(and(eq(musicas.igrejaId, ctx.igrejaId), inArray(musicas.id, ids)))
      .orderBy(asc(musicaPartes.ordem)),
  );
  type Linha = (typeof material)[number];
  const porId = new Map<string, Omit<Linha, "parte"> & { partes: NonNullable<Linha["parte"]>[] }>();
  for (const { parte, ...dados } of material) {
    const musica = porId.get(dados.id) ?? { ...dados, partes: [] };
    if (parte) musica.partes.push(parte);
    porId.set(dados.id, musica);
  }
  return {
    nome: culto.nome,
    ordem: ordem.map((item) => ({
      id: item.id,
      titulo: item.tituloRegistrado,
      tomCombinado: item.tomExecutado ?? item.tom,
      cantor: item.cantor,
      observacao: item.observacao,
      musica: item.musicaId ? porId.get(item.musicaId) ?? null : null,
    })),
  };
}

/** Cultos em que a música aparece (setlist ou cifra), do mais recente para o mais antigo. */
export async function historicoDaMusica(db: Db, ctx: ContextoIgreja, musicaId: string): Promise<Uso[]> {
  if (!UUID.test(musicaId)) return [];
  return naIgreja(db, ctx, (tx) =>
    tx
      .selectDistinct({ cultoId: cultos.id, data: cultos.data, nome: cultos.nome, ocasiao: cultos.ocasiao })
      .from(cultoItens)
      .innerJoin(cultos, and(eq(cultos.igrejaId, cultoItens.igrejaId), eq(cultos.id, cultoItens.cultoId)))
      .where(and(eq(cultoItens.igrejaId, ctx.igrejaId), eq(cultoItens.musicaId, musicaId), isNull(cultos.arquivadoEm)))
      .orderBy(desc(cultos.data)),
  );
}

export type ResumoUso = { vezes: number; ultima: string };

/** Para cada música: em quantos cultos apareceu e a data do mais recente. */
export async function resumoDeUso(db: Db, ctx: ContextoIgreja): Promise<Map<string, ResumoUso>> {
  const linhas = await naIgreja(db, ctx, (tx) =>
    tx
      .select({
        musicaId: cultoItens.musicaId,
        vezes: sql<number>`count(distinct ${cultoItens.cultoId})::int`,
        ultima: sql<string>`max(${cultos.data})::text`,
      })
      .from(cultoItens)
      .innerJoin(cultos, and(eq(cultos.igrejaId, cultoItens.igrejaId), eq(cultos.id, cultoItens.cultoId)))
      .where(and(eq(cultoItens.igrejaId, ctx.igrejaId), isNotNull(cultoItens.musicaId), isNull(cultos.arquivadoEm)))
      .groupBy(cultoItens.musicaId),
  );
  return new Map(linhas.map((l) => [l.musicaId!, { vezes: Number(l.vezes), ultima: l.ultima }]));
}

/** Cultos não arquivados com as músicas de cada um (sem repetir), para as sugestões. */
export async function historicoParaSugestoes(db: Db, ctx: ContextoIgreja): Promise<CultoHistorico[]> {
  exigirPermissao(ctx.papel, "ver_equipe");
  return (await listarCultos(db, ctx)).map((c) => ({
    id: c.id,
    data: c.data,
    nome: c.nome,
    ocasiao: c.ocasiao,
    musicas: [...new Set(c.itens.flatMap((i) => (i.musicaId ? [i.musicaId] : [])))],
  }));
}

/** Quantos cultos usaram cada música entre duas datas (para o painel por período). */
export async function usoNoPeriodo(db: Db, ctx: ContextoIgreja, desde: string, ate: string): Promise<Map<string, number>> {
  const linhas = await naIgreja(db, ctx, (tx) =>
    tx
      .select({ musicaId: cultoItens.musicaId, vezes: sql<number>`count(distinct ${cultoItens.cultoId})::int` })
      .from(cultoItens)
      .innerJoin(cultos, and(eq(cultos.igrejaId, cultoItens.igrejaId), eq(cultos.id, cultoItens.cultoId)))
      .where(and(
        eq(cultoItens.igrejaId, ctx.igrejaId),
        isNotNull(cultoItens.musicaId),
        isNull(cultos.arquivadoEm),
        sql`${cultos.data} between ${desde}::date and ${ate}::date`,
      ))
      .groupBy(cultoItens.musicaId),
  );
  return new Map(linhas.map((l) => [l.musicaId!, Number(l.vezes)]));
}

// ---------------------------------------------------------------- montagem do culto

export class NaoEncontrado extends Error {
  constructor(oque: "Culto" | "Item" | "Música" | "Pessoa" | "Escala") {
    super(`${oque} não ${oque === "Culto" || oque === "Item" ? "encontrado" : "encontrada"} nesta igreja.`);
    this.name = "NaoEncontrado";
  }
}

export async function criarCulto(db: Db, ctx: ContextoIgreja, entrada: NovoCulto): Promise<Culto> {
  exigirPermissao(ctx.papel, "montar_culto");
  const dados = esquemaNovoCulto.parse(entrada);
  const nome = dados.nome ?? nomePadraoCulto(dados.data, dados.ocasiao);
  const [criado] = await naIgreja(db, ctx, async (tx) => {
    // Quem cria costuma ser quem está à frente (RF-27); dá para trocar depois.
    const [eu] = await tx.select({ id: pessoas.id }).from(pessoas)
      .where(and(eq(pessoas.igrejaId, ctx.igrejaId), eq(pessoas.usuarioId, ctx.usuarioId))).limit(1);
    return tx.insert(cultos).values({ ...dados, nome, igrejaId: ctx.igrejaId, responsavelId: eu?.id ?? null }).returning();
  });
  return criado;
}

export async function definirArquivoCulto(db: Db, ctx: ContextoIgreja, id: string, arquivar: boolean) {
  exigirPermissao(ctx.papel, "montar_culto");
  if (!UUID.test(id)) throw new NaoEncontrado("Culto");
  await naIgreja(db, ctx, async (tx) => {
    const [culto] = await tx.update(cultos)
      .set({ arquivadoEm: arquivar ? sql`coalesce(${cultos.arquivadoEm}, now())` : null })
      .where(and(eq(cultos.igrejaId, ctx.igrejaId), eq(cultos.id, id)))
      .returning({ id: cultos.id });
    if (!culto) throw new NaoEncontrado("Culto");
  });
}

export class CultoEncerrado extends Error {
  constructor() {
    super("Este culto já foi encerrado: a ordem e os tons viraram histórico e não mudam mais.");
    this.name = "CultoEncerrado";
  }
}

export class CultoImportado extends Error {
  constructor() {
    super("Culto importado dos documentos não pode ser apagado; use Arquivar (a importação o recriaria).");
    this.name = "CultoImportado";
  }
}

/**
 * Apaga de vez um culto criado no app (e seus itens, por cascata). Para corrigir criação errada.
 * Cultos importados só podem ser arquivados: o histórico vem do documento e a importação,
 * que é idempotente pela chave, os recriaria.
 */
export async function apagarCulto(db: Db, ctx: ContextoIgreja, id: string): Promise<void> {
  exigirPermissao(ctx.papel, "montar_culto");
  if (!UUID.test(id)) throw new NaoEncontrado("Culto");
  await naIgreja(db, ctx, async (tx) => {
    const [culto] = await tx
      .select({ chave: cultos.chaveImportacao })
      .from(cultos)
      .where(and(eq(cultos.igrejaId, ctx.igrejaId), eq(cultos.id, id)))
      .for("update");
    if (!culto) throw new NaoEncontrado("Culto");
    if (culto.chave) throw new CultoImportado();
    await tx.delete(cultos).where(and(eq(cultos.igrejaId, ctx.igrejaId), eq(cultos.id, id)));
  });
}

/** Acrescenta uma música do repertório ao fim da ordem do culto. */
export async function adicionarItem(db: Db, ctx: ContextoIgreja, cultoId: string, entrada: NovoItem): Promise<CultoItem> {
  const dados = esquemaItem.parse(entrada);
  if (!UUID.test(cultoId)) throw new NaoEncontrado("Culto");
  return naIgreja(db, ctx, async (tx) => {
    await exigirMontarRepertorio(tx, ctx, cultoId);
    await travarCultoAtivo(tx, ctx, cultoId);
    const [musica] = await tx
      .select({ titulo: musicas.titulo })
      .from(musicas)
      .where(and(eq(musicas.igrejaId, ctx.igrejaId), eq(musicas.id, dados.musicaId)));
    if (!musica) throw new NaoEncontrado("Música");
    return inserirNoFim(tx, ctx, cultoId, dados.musicaId, musica.titulo, dados);
  });
}

export type FaixaParaCulto = DadosCatalogo;

/**
 * Um toque na busca do culto: reaproveita a ficha da igreja com mesmo título e artista
 * (ver mesmaMusica) ou cria a ficha com os metadados do catálogo, e põe no fim da ordem.
 * O líder do culto também pode trazer música nova, mesmo sem "editar_repertorio": a ficha nasce
 * só com os dados do catálogo. Tudo numa transação: ou entra inteiro ou nada.
 */
export async function adicionarDoCatalogo(
  db: Db,
  ctx: ContextoIgreja,
  cultoId: string,
  faixa: FaixaParaCulto,
): Promise<{ item: CultoItem; musicaId: string; criada: boolean }> {
  if (!UUID.test(cultoId)) throw new NaoEncontrado("Culto");
  const base = validarNovaMusica({ titulo: faixa.titulo, artista: faixa.artista, bpm: faixa.bpm ?? "" });
  return naIgreja(db, ctx, async (tx) => {
    await exigirMontarRepertorio(tx, ctx, cultoId);
    await travarCultoAtivo(tx, ctx, cultoId);
    const fichas = await tx
      .select({ id: musicas.id, titulo: musicas.titulo, artista: musicas.artista, letra: musicas.letra, linkVideo: musicas.linkVideo })
      .from(musicas)
      .where(eq(musicas.igrejaId, ctx.igrejaId));
    let ficha = melhorFicha(fichas, faixa);
    const criada = !ficha;
    if (!ficha) {
      [ficha] = await tx
        .insert(musicas)
        .values({
          ...base,
          linkAudio: faixa.linkAudio,
          capaUrl: faixa.capaUrl,
          linkVideo: faixa.linkVideo ?? null,
          letra: faixa.letra?.texto ?? null,
          letraFonte: faixa.letra ? faixa.letra.fonte : null,
          igrejaId: ctx.igrejaId,
          criadoPor: ctx.usuarioId,
        })
        .returning({ id: musicas.id, titulo: musicas.titulo, artista: musicas.artista, letra: musicas.letra, linkVideo: musicas.linkVideo });
    } else if ((!ficha.letra && faixa.letra) || (!ficha.linkVideo && faixa.linkVideo)) {
      // Ficha existente: só completa o que está vazio; nunca sobrescreve o que a equipe salvou.
      await tx
        .update(musicas)
        .set({
          ...(!ficha.letra && faixa.letra ? { letra: faixa.letra.texto, letraFonte: faixa.letra.fonte } : {}),
          ...(!ficha.linkVideo && faixa.linkVideo ? { linkVideo: faixa.linkVideo } : {}),
        })
        .where(and(eq(musicas.igrejaId, ctx.igrejaId), eq(musicas.id, ficha.id)));
    }
    const item = await inserirNoFim(tx, ctx, cultoId, ficha.id, ficha.titulo, { tom: null, cantor: null, observacao: null });
    return { item, musicaId: ficha.id, criada };
  });
}

/** Quem usa o app lidera este culto? (regra em lideresDoCulto) */
async function lidera(tx: Tx, ctx: ContextoIgreja, cultoId: string): Promise<boolean> {
  const [eu] = await tx.select({ id: pessoas.id }).from(pessoas)
    .where(and(eq(pessoas.igrejaId, ctx.igrejaId), eq(pessoas.usuarioId, ctx.usuarioId), eq(pessoas.ativo, true)));
  if (!eu) return false;
  const [culto] = await tx.select({ responsavelId: cultos.responsavelId }).from(cultos)
    .where(and(eq(cultos.igrejaId, ctx.igrejaId), eq(cultos.id, cultoId)));
  if (!culto) return false;
  const escala = await tx.select({ pessoaId: escalas.pessoaId, funcao: escalas.funcao, status: escalas.status }).from(escalas)
    .where(and(eq(escalas.igrejaId, ctx.igrejaId), eq(escalas.cultoId, cultoId)));
  return lideresDoCulto(escala, culto.responsavelId).includes(eu.id);
}

/**
 * Escolher as músicas de um culto: quem tem "montar_culto" ou quem lidera ESTE culto, qualquer
 * que seja o papel. Escala, responsável, arquivar e encerrar continuam exigindo a permissão.
 */
async function exigirMontarRepertorio(tx: Tx, ctx: ContextoIgreja, cultoId: string): Promise<void> {
  if (!pode(ctx.papel, "montar_culto") && !(await lidera(tx, ctx, cultoId))) throw new SemPermissao("montar_culto");
}

/** Para as telas: mostrar ou não os botões de escolher músicas deste culto. */
export async function podeMontarRepertorio(db: Db, ctx: ContextoIgreja, cultoId: string): Promise<boolean> {
  if (pode(ctx.papel, "montar_culto")) return true;
  return UUID.test(cultoId) && naIgreja(db, ctx, (tx) => lidera(tx, ctx, cultoId));
}

/**
 * Abre vários cultos de uma vez (os domingos do mês), sem responsável: quem lidera cada um sai
 * da escala. Data que já tem culto é pulada, então repetir o envio não duplica nada.
 */
export async function criarCultosDoMes(db: Db, ctx: ContextoIgreja, entradas: { data: string; ocasiao?: string | null }[]): Promise<number> {
  exigirPermissao(ctx.papel, "montar_culto");
  const dados = entradas.slice(0, 31).map((e) => esquemaNovoCulto.parse(e));
  if (dados.length === 0) return 0;
  return naIgreja(db, ctx, async (tx) => {
    // Dois toques seguidos no botão entram em fila aqui.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`cultos:${ctx.igrejaId}`}))`);
    const existentes = await tx.select({ data: cultos.data }).from(cultos)
      .where(and(eq(cultos.igrejaId, ctx.igrejaId), inArray(cultos.data, dados.map((d) => d.data)), isNull(cultos.arquivadoEm)));
    const ocupadas = new Set(existentes.map((c) => c.data));
    const novos = dados.filter((d) => !ocupadas.has(d.data) && ocupadas.add(d.data));
    if (novos.length === 0) return 0;
    await tx.insert(cultos).values(novos.map((d) => ({ ...d, nome: d.nome ?? nomePadraoCulto(d.data, d.ocasiao), igrejaId: ctx.igrejaId })));
    return novos.length;
  });
}

async function travarCultoAtivo(tx: Tx, ctx: ContextoIgreja, cultoId: string) {
  const [culto] = await tx
    .select({ id: cultos.id, encerradoEm: cultos.encerradoEm })
    .from(cultos)
    .where(and(eq(cultos.igrejaId, ctx.igrejaId), eq(cultos.id, cultoId), isNull(cultos.arquivadoEm)))
    .for("update");
  if (!culto) throw new NaoEncontrado("Culto");
  if (culto.encerradoEm) throw new CultoEncerrado();
}

async function inserirNoFim(
  tx: Tx,
  ctx: ContextoIgreja,
  cultoId: string,
  musicaId: string,
  titulo: string,
  extra: { tom: string | null; cantor: string | null; observacao: string | null },
): Promise<CultoItem> {
  const [{ ultima }] = await tx
    .select({ ultima: sql<number>`coalesce(max(${cultoItens.posicao}), 0)::int` })
    .from(cultoItens)
    .where(and(eq(cultoItens.igrejaId, ctx.igrejaId), eq(cultoItens.cultoId, cultoId), eq(cultoItens.fonte, "setlist")));
  const [item] = await tx
    .insert(cultoItens)
    .values({
      igrejaId: ctx.igrejaId,
      cultoId,
      fonte: "setlist",
      posicao: Number(ultima) + 1,
      musicaId,
      tituloRegistrado: titulo,
      ...extra,
    })
    .returning();
  return item;
}

async function itemDaIgreja(tx: Tx, ctx: ContextoIgreja, itemId: string) {
  if (!UUID.test(itemId)) throw new NaoEncontrado("Item");
  const [item] = await tx
    .select()
    .from(cultoItens)
    .where(and(eq(cultoItens.igrejaId, ctx.igrejaId), eq(cultoItens.id, itemId)));
  if (!item) throw new NaoEncontrado("Item");
  const [ativo] = await tx.select({ id: cultos.id, encerradoEm: cultos.encerradoEm }).from(cultos)
    .where(and(eq(cultos.igrejaId, ctx.igrejaId), eq(cultos.id, item.cultoId), isNull(cultos.arquivadoEm)))
    .for("share");
  if (!ativo) throw new NaoEncontrado("Culto");
  if (ativo.encerradoEm) throw new CultoEncerrado();
  return item;
}

/** Tom, cantor e observação de um item. Qualquer papel com "editar_tom_item" pode ajustar (RF-15). */
export async function ajustarItem(db: Db, ctx: ContextoIgreja, itemId: string, entrada: AjusteItem): Promise<CultoItem> {
  exigirPermissao(ctx.papel, "editar_tom_item");
  const dados = esquemaAjusteItem.parse(entrada);
  return naIgreja(db, ctx, async (tx) => {
    const atual = await itemDaIgreja(tx, ctx, itemId);
    if (dados.pessoaId) {
      const pessoa = await pessoaDaIgreja(tx, ctx, dados.pessoaId);
      if (!pessoa) throw new NaoEncontrado("Pessoa");
      dados.cantor = pessoa.nome;
      if (atual.musicaId) {
        // Sem tom escolhido, vale o habitual da pessoa (ou o da última vez que ela cantou).
        // Com tom e sem habitual, este tom vira o habitual. Um habitual existente só muda
        // por ação explícita (definirTomHabitual): cantar uma vez em outro tom não o altera.
        const habitual = await obterTomHabitual(tx, ctx, pessoa.id, atual.musicaId);
        if (!dados.tom) dados.tom = habitual?.tom ?? (await ultimoTom(tx, ctx, pessoa.id, atual.musicaId, atual.cultoId));
        else if (!habitual) await gravarTomHabitual(tx, ctx, pessoa.id, atual.musicaId, dados.tom);
      }
    }
    const [item] = await tx
      .update(cultoItens)
      .set({ ...dados, alteradoEm: new Date(), alteradoPor: ctx.usuarioId })
      .where(and(eq(cultoItens.igrejaId, ctx.igrejaId), eq(cultoItens.id, itemId)))
      .returning();
    return item;
  });
}

async function ultimoTom(tx: Tx, ctx: ContextoIgreja, pessoaId: string, musicaId: string, exceto: string) {
  const [ultimo] = await tx
    .select({ tom: cultoItens.tom })
    .from(cultoItens)
    .innerJoin(cultos, and(eq(cultos.igrejaId, cultoItens.igrejaId), eq(cultos.id, cultoItens.cultoId)))
    .where(and(
      eq(cultoItens.igrejaId, ctx.igrejaId),
      eq(cultoItens.pessoaId, pessoaId),
      eq(cultoItens.musicaId, musicaId),
      isNotNull(cultoItens.tom),
      isNull(cultos.arquivadoEm),
      sql`${cultos.id} <> ${exceto}`,
    ))
    .orderBy(desc(cultos.data))
    .limit(1);
  return ultimo?.tom ?? null;
}

export async function removerItem(db: Db, ctx: ContextoIgreja, itemId: string): Promise<void> {
  await naIgreja(db, ctx, async (tx) => {
    const item = await itemDaIgreja(tx, ctx, itemId);
    await exigirMontarRepertorio(tx, ctx, item.cultoId);
    await tx.delete(cultoItens).where(and(eq(cultoItens.igrejaId, ctx.igrejaId), eq(cultoItens.id, itemId)));
  });
}

/** Troca o item de lugar com o vizinho de cima ou de baixo (na mesma lista). */
export async function moverItem(db: Db, ctx: ContextoIgreja, itemId: string, direcao: "subir" | "descer"): Promise<void> {
  await naIgreja(db, ctx, async (tx) => {
    const item = await itemDaIgreja(tx, ctx, itemId);
    await exigirMontarRepertorio(tx, ctx, item.cultoId);
    const irmaos = await tx
      .select()
      .from(cultoItens)
      .where(and(eq(cultoItens.igrejaId, ctx.igrejaId), eq(cultoItens.cultoId, item.cultoId), eq(cultoItens.fonte, item.fonte)))
      .orderBy(asc(cultoItens.posicao))
      .for("update");
    const i = irmaos.findIndex((x) => x.id === item.id);
    const vizinho = irmaos[direcao === "subir" ? i - 1 : i + 1];
    if (!vizinho) return;
    // A posição é única por lista: passa por um valor provisório para trocar as duas.
    const onde = (id: string) => and(eq(cultoItens.igrejaId, ctx.igrejaId), eq(cultoItens.id, id));
    await tx.update(cultoItens).set({ posicao: -1 }).where(onde(item.id));
    await tx.update(cultoItens).set({ posicao: item.posicao }).where(onde(vizinho.id));
    await tx.update(cultoItens).set({ posicao: vizinho.posicao }).where(onde(item.id));
  });
}

// ---------------------------------------------------------------- ciclo do culto (RF-10, RF-16, RF-27)

/** Quem está à frente do louvor neste culto (RF-27). null tira. Papel com "montar_culto". */
export async function definirResponsavel(db: Db, ctx: ContextoIgreja, cultoId: string, pessoaId: string | null): Promise<void> {
  exigirPermissao(ctx.papel, "montar_culto");
  if (!UUID.test(cultoId)) throw new NaoEncontrado("Culto");
  await naIgreja(db, ctx, async (tx) => {
    await travarCultoAtivo(tx, ctx, cultoId);
    if (pessoaId && !(await pessoaDaIgreja(tx, ctx, pessoaId))) throw new NaoEncontrado("Pessoa");
    await tx.update(cultos).set({ responsavelId: pessoaId })
      .where(and(eq(cultos.igrejaId, ctx.igrejaId), eq(cultos.id, cultoId)));
  });
}

export const esquemaDuplicar = esquemaNovoCulto.pick({ data: true, nome: true, ocasiao: true });

/**
 * Novo culto a partir de outro (RF-10): mesma ordem, músicas, tons e quem canta.
 * Não copia escala, responsável nem observações, que mudam de um culto para o outro.
 * Se a origem só tem as "cifras do documento" (cultos importados), elas viram a ordem.
 */
export async function duplicarCulto(
  db: Db,
  ctx: ContextoIgreja,
  origemId: string,
  entrada: { data: string; nome?: string | null; ocasiao?: string | null },
): Promise<Culto> {
  exigirPermissao(ctx.papel, "montar_culto");
  if (!UUID.test(origemId)) throw new NaoEncontrado("Culto");
  const dados = esquemaDuplicar.parse({ nome: null, ocasiao: null, ...entrada });
  return naIgreja(db, ctx, async (tx) => {
    const [origem] = await tx.select().from(cultos)
      .where(and(eq(cultos.igrejaId, ctx.igrejaId), eq(cultos.id, origemId)));
    if (!origem) throw new NaoEncontrado("Culto");
    const itens = await tx.select().from(cultoItens)
      .where(and(eq(cultoItens.igrejaId, ctx.igrejaId), eq(cultoItens.cultoId, origemId)));
    const ordem = itensPrincipais(itens);
    const ocasiao = dados.ocasiao ?? origem.ocasiao;
    const [eu] = await tx.select({ id: pessoas.id }).from(pessoas)
      .where(and(eq(pessoas.igrejaId, ctx.igrejaId), eq(pessoas.usuarioId, ctx.usuarioId))).limit(1);
    const [novo] = await tx.insert(cultos).values({
      igrejaId: ctx.igrejaId,
      data: dados.data,
      nome: dados.nome ?? nomePadraoCulto(dados.data, ocasiao),
      ocasiao,
      responsavelId: eu?.id ?? null,
    }).returning();
    if (ordem.length > 0) {
      await tx.insert(cultoItens).values(ordem.map((item, i) => ({
        igrejaId: ctx.igrejaId,
        cultoId: novo.id,
        fonte: "setlist" as const,
        posicao: i + 1,
        musicaId: item.musicaId,
        tituloRegistrado: item.tituloRegistrado,
        // O tom de partida é o que foi tocado (se encerrado) ou o planejado.
        tom: item.tomExecutado ?? item.tom,
        cantor: item.cantor,
        pessoaId: item.pessoaId,
        observacao: item.observacao,
      })));
    }
    return novo;
  });
}

/**
 * Encerra o culto (RF-16): grava o tom em que cada música foi de fato tocada e congela
 * a ordem. Sem informar, o tocado é o planejado. Depois disso o culto não muda mais
 * (cadastros podem mudar; o histórico, não). Papel com "montar_culto".
 */
export async function encerrarCulto(
  db: Db,
  ctx: ContextoIgreja,
  cultoId: string,
  tocados: Record<string, string | null | undefined> = {},
): Promise<void> {
  exigirPermissao(ctx.papel, "montar_culto");
  if (!UUID.test(cultoId)) throw new NaoEncontrado("Culto");
  const validos = Object.fromEntries(
    Object.entries(tocados).map(([id, tom]) => [id, tomOpcional.parse(tom ?? null)]),
  );
  await naIgreja(db, ctx, async (tx) => {
    await travarCultoAtivo(tx, ctx, cultoId);
    const itens = await tx.select().from(cultoItens)
      .where(and(eq(cultoItens.igrejaId, ctx.igrejaId), eq(cultoItens.cultoId, cultoId)));
    for (const item of itens) {
      const tom = validos[item.id] ?? item.tom;
      await tx.update(cultoItens).set({ tomExecutado: tom })
        .where(and(eq(cultoItens.igrejaId, ctx.igrejaId), eq(cultoItens.id, item.id)));
    }
    await tx.update(cultos).set({ encerradoEm: new Date(), encerradoPor: ctx.usuarioId })
      .where(and(eq(cultos.igrejaId, ctx.igrejaId), eq(cultos.id, cultoId)));
  });
}

/** Desfaz um encerramento feito por engano. Só administrador. Os tons tocados ficam guardados. */
export async function reabrirCulto(db: Db, ctx: ContextoIgreja, cultoId: string): Promise<void> {
  exigirPermissao(ctx.papel, "administrar");
  if (!UUID.test(cultoId)) throw new NaoEncontrado("Culto");
  await naIgreja(db, ctx, async (tx) => {
    const [c] = await tx.update(cultos).set({ encerradoEm: null, encerradoPor: null })
      .where(and(eq(cultos.igrejaId, ctx.igrejaId), eq(cultos.id, cultoId)))
      .returning({ id: cultos.id });
    if (!c) throw new NaoEncontrado("Culto");
  });
}
