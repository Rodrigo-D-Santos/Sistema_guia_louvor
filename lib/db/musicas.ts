// Repositório de músicas. Toda função exige ContextoIgreja e filtra por igreja_id.

import { and, asc, eq } from "drizzle-orm";
import type { Db } from "./conexao";
import { naIgreja, type ContextoIgreja } from "./contexto";
import { musicaPartes, musicas, type Musica, type MusicaParte } from "./schema";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Uma música da igreja com as partes em ordem; null se não existir nesta igreja. */
export async function obterMusica(
  db: Db,
  ctx: ContextoIgreja,
  id: string,
): Promise<(Musica & { partes: MusicaParte[] }) | null> {
  if (!UUID.test(id)) return null;
  return naIgreja(db, ctx, async (tx) => {
    const [musica] = await tx
      .select()
      .from(musicas)
      .where(and(eq(musicas.igrejaId, ctx.igrejaId), eq(musicas.id, id)));
    if (!musica) return null;
    const partes = await tx
      .select()
      .from(musicaPartes)
      .where(and(eq(musicaPartes.igrejaId, ctx.igrejaId), eq(musicaPartes.musicaId, id)))
      .orderBy(asc(musicaPartes.ordem));
    return { ...musica, partes };
  });
}
import { exigirPermissao } from "../dominio/permissoes";
import { validarNovaMusica, type NovaMusica } from "../dominio/musica";

export async function listarMusicas(db: Db, ctx: ContextoIgreja): Promise<Musica[]> {
  return naIgreja(db, ctx, (tx) =>
    tx.select().from(musicas).where(eq(musicas.igrejaId, ctx.igrejaId)).orderBy(asc(musicas.titulo)),
  );
}

export async function criarMusica(db: Db, ctx: ContextoIgreja, entrada: NovaMusica): Promise<Musica> {
  exigirPermissao(ctx.papel, "editar_repertorio");
  const dados = validarNovaMusica(entrada);
  const [criada] = await naIgreja(db, ctx, (tx) =>
    tx
      .insert(musicas)
      .values({ ...dados, igrejaId: ctx.igrejaId, criadoPor: ctx.usuarioId })
      .returning(),
  );
  return criada;
}
