// Grava um plano de importação (lib/dominio/importacao.ts) em UMA igreja.
//
// Idempotente e conservador: o que já foi importado antes (mesma chave) não é
// tocado, nem as partes e itens desses registros. Assim, rodar de novo não
// duplica nada e não desfaz edições feitas depois no app.
//
// Roda com a conexão administrativa (dona das tabelas), como o seed: o escopo da
// igreja vem do igrejaId explícito em todas as gravações e consultas.

import { and, eq, inArray, isNotNull, sql } from "drizzle-orm";
import type { Db } from "./conexao";
import { cultoItens, cultos, musicaPartes, musicas } from "./schema";
import type { PlanoImportacao } from "../dominio/importacao";

export type ResultadoImportacao = {
  musicasNovas: number;
  musicasExistentes: number;
  partesNovas: number;
  cultosNovos: number;
  cultosExistentes: number;
  itensNovos: number;
  itensSemMusica: number;
};

export async function aplicarImportacao(db: Db, igrejaId: string, plano: PlanoImportacao): Promise<ResultadoImportacao> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select set_config('app.igreja_id', ${igrejaId}, true)`);

    // 1. Músicas: insere só as chaves que ainda não existem nesta igreja.
    const novasMusicas = plano.musicas.length
      ? await tx
          .insert(musicas)
          .values(plano.musicas.map((m) => ({
            igrejaId,
            titulo: m.titulo,
            artista: m.artista,
            tomOriginal: m.tomOriginal,
            bpm: m.bpm,
            compasso: m.compasso,
            observacoes: m.observacoes,
            chaveImportacao: m.chave,
          })))
          .onConflictDoNothing({ target: [musicas.igrejaId, musicas.chaveImportacao] })
          .returning({ id: musicas.id, chave: musicas.chaveImportacao })
      : [];

    const idDaMusica = new Map<string, string>();
    const chavesMusicas = plano.musicas.map((m) => m.chave);
    if (chavesMusicas.length) {
      const todas = await tx
        .select({ id: musicas.id, chave: musicas.chaveImportacao })
        .from(musicas)
        .where(and(eq(musicas.igrejaId, igrejaId), isNotNull(musicas.chaveImportacao), inArray(musicas.chaveImportacao, chavesMusicas)));
      for (const m of todas) idDaMusica.set(m.chave!, m.id);
    }

    // 2. Partes: só das músicas criadas agora.
    const criadas = new Set(novasMusicas.map((m) => m.chave!));
    const partes = plano.musicas
      .filter((m) => criadas.has(m.chave))
      .flatMap((m) => m.partes.map((p) => ({ igrejaId, musicaId: idDaMusica.get(m.chave)!, ...p })));
    if (partes.length) await tx.insert(musicaPartes).values(partes);

    // 3. Cultos e itens (itens só dos cultos criados agora).
    const novosCultos = plano.cultos.length
      ? await tx
          .insert(cultos)
          .values(plano.cultos.map((c) => ({
            igrejaId,
            data: c.data,
            nome: c.nome,
            ocasiao: c.ocasiao,
            observacoes: c.observacoes,
            linkDocumento: c.linkDocumento,
            chaveImportacao: c.chave,
          })))
          .onConflictDoNothing({ target: [cultos.igrejaId, cultos.chaveImportacao] })
          .returning({ id: cultos.id, chave: cultos.chaveImportacao })
      : [];

    const idDoCulto = new Map(novosCultos.map((c) => [c.chave!, c.id]));
    const itens = plano.cultos
      .filter((c) => idDoCulto.has(c.chave))
      .flatMap((c) => c.itens.map((i) => ({
        igrejaId,
        cultoId: idDoCulto.get(c.chave)!,
        fonte: i.fonte,
        posicao: i.posicao,
        tituloRegistrado: i.tituloRegistrado,
        musicaId: i.musicaChave ? idDaMusica.get(i.musicaChave) ?? null : null,
      })));
    if (itens.length) await tx.insert(cultoItens).values(itens);

    return {
      musicasNovas: novasMusicas.length,
      musicasExistentes: plano.musicas.length - novasMusicas.length,
      partesNovas: partes.length,
      cultosNovos: novosCultos.length,
      cultosExistentes: plano.cultos.length - novosCultos.length,
      itensNovos: itens.length,
      itensSemMusica: itens.filter((i) => i.musicaId === null).length,
    };
  });
}
