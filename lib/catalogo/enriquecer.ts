// Completa uma faixa do catálogo com o que dá para puxar de forma gratuita e autorizada:
// letra (LRCLIB, marcada com a fonte) e vídeo do YouTube (só com chave). Falhas viram "sem dado".

import type { FaixaCatalogo } from "./deezer";
import { buscarLetra } from "./lrclib";
import { buscarVideo } from "./youtube";

export const FONTE_LRCLIB = "LRCLIB";

export async function enriquecerFaixa(faixa: FaixaCatalogo, chaveYoutube: string | undefined) {
  const [letra, linkVideo] = await Promise.all([
    buscarLetra({ titulo: faixa.titulo, artista: faixa.artista, album: faixa.album, duracaoSeg: faixa.duracaoSeg }),
    buscarVideo(faixa.titulo, faixa.artista, chaveYoutube),
  ]);
  return {
    titulo: faixa.titulo,
    artista: faixa.artista,
    bpm: faixa.bpm,
    linkAudio: faixa.link,
    capaUrl: faixa.capa,
    letra: letra ? { texto: letra.letra, fonte: FONTE_LRCLIB } : null,
    linkVideo,
  };
}
