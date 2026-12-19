"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { buscarVideo } from "@/lib/catalogo/youtube";
import { musicasSemVideo, preencherVideoAutomatico } from "@/lib/db/musicas";
import { chaveYoutube, exigirContexto, obterDb } from "@/lib/servidor";

// Cada busca no YouTube custa 100 da cota diária de 10.000 (cerca de 100 por dia) e o Worker
// tem limite de requisições por chamada, então cada clique completa um lote pequeno.
const LOTE = 20;
const SIMULTANEAS = 5;

/**
 * Procura no YouTube o vídeo das músicas que ainda não têm e grava só nas fichas sem vídeo.
 * "pular" conta as que o YouTube não achou nos cliques anteriores, para o próximo lote seguir adiante.
 */
export async function completarVideos(igreja: string, d: FormData): Promise<void> {
  const ctx = await exigirContexto(igreja);
  const db = obterDb();
  const chave = chaveYoutube();
  const base = `/${ctx.igrejaSlug}/musicas/painel`;
  if (!chave) redirect(`${base}?videos=sem-chave`);

  const pular = Math.max(0, Number(d.get("pular")) || 0);
  const { lote } = await musicasSemVideo(db, ctx, LOTE, pular);
  let achados = 0;
  for (let i = 0; i < lote.length; i += SIMULTANEAS) {
    const grupo = lote.slice(i, i + SIMULTANEAS);
    const links = await Promise.all(grupo.map((m) => buscarVideo(m.titulo, m.artista, chave)));
    for (let j = 0; j < grupo.length; j++) {
      const link = links[j];
      if (link && (await preencherVideoAutomatico(db, ctx, grupo[j].id, link))) achados++;
    }
  }
  const naoAchadas = pular + lote.length - achados;
  revalidatePath(`/${ctx.igrejaSlug}/musicas`, "layout");
  redirect(`${base}?videos=${achados}&pular=${naoAchadas}#videos`);
}
