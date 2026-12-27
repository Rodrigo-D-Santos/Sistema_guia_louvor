// Lembretes do dia: ao líder que ainda não escolheu as músicas e a quem está na escala.

import type { Aviso, DadosAparelho, Resultado } from "../avisos/push";
import type { Db } from "../db/conexao";
import { aparelhosDoUsuario, candidatosALembrete, escaladosAAvisar, esquecerAparelho, liberarLembrete, reservarLembrete, type Candidato, type Chave } from "../db/lembretes";
import { caminhoCulto, caminhoEscolherMusicas, diasAte, ETAPAS, ETAPAS_ESCALA, etapaDoLembrete, textoEscala, textoLembrete } from "../dominio/lembrete";

/** Manda um aviso a todos os aparelhos da conta e apaga os que não existem mais. Devolve quantos receberam. */
export async function avisarUsuario(
  db: Db,
  usuarioId: string,
  aviso: Aviso,
  enviar: (a: DadosAparelho, aviso: Aviso) => Promise<Resultado>,
): Promise<number> {
  let entregues = 0;
  for (const aparelho of await aparelhosDoUsuario(db, usuarioId)) {
    const r = await enviar(aparelho, aviso);
    if (r === "entregue") entregues++;
    if (r === "expirado") await esquecerAparelho(db, usuarioId, aparelho.endpoint);
  }
  return entregues;
}

export async function enviarLembretes(
  db: Db,
  hoje: string,
  enviar: (a: DadosAparelho, aviso: Aviso) => Promise<Resultado>,
): Promise<{ enviados: number; falhas: number }> {
  const total = { enviados: 0, falhas: 0 };

  async function lembrar(c: Candidato, tipo: Chave["tipo"], etapas: readonly number[], aviso: Aviso) {
    const etapa = etapaDoLembrete(diasAte(hoje, c.data), etapas);
    if (etapa === null) return;
    const chave: Chave = { cultoId: c.cultoId, pessoaId: c.pessoaId, tipo, etapa };
    // O erro de uma pessoa não impede o aviso das outras.
    try {
      if (!(await reservarLembrete(db, c.ctx, chave))) return;
      if ((await avisarUsuario(db, c.ctx.usuarioId, aviso, enviar)) > 0) total.enviados++;
      else {
        await liberarLembrete(db, c.ctx, chave);
        total.falhas++;
      }
    } catch (e) {
      total.falhas++;
      console.error(`lembrete (${tipo}) do culto ${c.cultoId} falhou:`, e instanceof Error ? e.message : e);
    }
  }

  const semMusicas = await candidatosALembrete(db, hoje);
  for (const c of semMusicas) {
    const caminho = caminhoEscolherMusicas(c.ctx.igrejaSlug, c.cultoId);
    await lembrar(c, "musicas", ETAPAS, { ...textoLembrete({ ...c, hoje }), caminho, marca: `musicas:${c.cultoId}` });
  }

  // Líder que ainda deve as músicas recebe só aquele lembrete, para não chegarem dois do mesmo culto.
  const devendo = new Set(semMusicas.map((c) => `${c.cultoId}:${c.pessoaId}`));
  for (const c of await escaladosAAvisar(db, hoje)) {
    if (devendo.has(`${c.cultoId}:${c.pessoaId}`)) continue;
    await lembrar(c, "escala", ETAPAS_ESCALA, { ...textoEscala({ ...c, hoje }), caminho: caminhoCulto(c.ctx.igrejaSlug, c.cultoId), marca: `escala:${c.cultoId}` });
  }
  return total;
}
