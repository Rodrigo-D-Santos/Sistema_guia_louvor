// Lembrete diário a quem lidera um culto e ainda não escolheu as músicas.

import type { Aviso, DadosAparelho, Resultado } from "../avisos/push";
import type { Db } from "../db/conexao";
import { aparelhosDoUsuario, candidatosALembrete, esquecerAparelho, liberarLembrete, reservarLembrete } from "../db/lembretes";
import { caminhoEscolherMusicas, diasAte, etapaDoLembrete, textoLembrete } from "../dominio/lembrete";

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
  for (const c of await candidatosALembrete(db, hoje)) {
    const etapa = etapaDoLembrete(diasAte(hoje, c.data));
    if (etapa === null) continue;
    const chave = { cultoId: c.cultoId, pessoaId: c.pessoaId, etapa };
    // O erro de um líder não impede o aviso dos outros.
    try {
      if (!(await reservarLembrete(db, c.ctx, chave))) continue;
      const { titulo, corpo } = textoLembrete({ nome: c.nome, data: c.data, musicas: c.musicas, hoje });
      const aviso = { titulo, corpo, caminho: caminhoEscolherMusicas(c.ctx.igrejaSlug, c.cultoId), marca: `musicas:${c.cultoId}` };
      if ((await avisarUsuario(db, c.ctx.usuarioId, aviso, enviar)) > 0) total.enviados++;
      else {
        await liberarLembrete(db, c.ctx, chave);
        total.falhas++;
      }
    } catch (e) {
      total.falhas++;
      console.error(`lembrete do culto ${c.cultoId} falhou:`, e instanceof Error ? e.message : e);
    }
  }
  return total;
}
