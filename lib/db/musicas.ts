// Repositório de músicas. Toda função exige ContextoIgreja e filtra por igreja_id.

import { asc, eq } from "drizzle-orm";
import type { Db } from "./conexao";
import { naIgreja, type ContextoIgreja } from "./contexto";
import { musicas, type Musica } from "./schema";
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
