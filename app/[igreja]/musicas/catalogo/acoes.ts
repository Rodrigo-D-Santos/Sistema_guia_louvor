"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { obterFaixa } from "@/lib/catalogo/deezer";
import { criarMusicaDoCatalogo } from "@/lib/db/musicas";
import { exigirContexto, obterDb } from "@/lib/servidor";

// Importa pelo id da faixa: os dados são buscados de novo no servidor, nunca vêm do formulário.
export async function importarFaixa(igreja: string, faixaId: string): Promise<void> {
  const ctx = await exigirContexto(igreja);
  const faixa = await obterFaixa(faixaId);
  if (!faixa) throw new Error("Faixa não encontrada no catálogo.");
  const musica = await criarMusicaDoCatalogo(obterDb(), ctx, {
    titulo: faixa.titulo,
    artista: faixa.artista,
    bpm: faixa.bpm,
    linkAudio: faixa.link,
    capaUrl: faixa.capa,
  });
  revalidatePath(`/${igreja}/musicas`);
  redirect(`/${igreja}/musicas/${musica.id}/editar`);
}
