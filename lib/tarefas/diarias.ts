// Rotina diária do Worker (gatilho das 12h UTC em cloudflare.config.ts).

import { enviarAviso, lerChaves } from "../avisos/push";
import { criarDb } from "../db/conexao";
import { hojeEmBrasilia } from "../dominio/datas";
import { enviarLembretes } from "./lembretes";

export type AmbienteTarefas = {
  HYPERDRIVE: { connectionString: string };
  BETTER_AUTH_URL: string;
  AVISOS_CHAVES?: string;
};

export async function executarTarefasDiarias(env: AmbienteTarefas, agora: Date): Promise<void> {
  const chaves = lerChaves(env.AVISOS_CHAVES, env.BETTER_AUTH_URL);
  if (!chaves) {
    console.log("tarefas diárias: avisos desligados (falta AVISOS_CHAVES)");
    return;
  }
  const db = criarDb(env.HYPERDRIVE.connectionString);
  try {
    const r = await enviarLembretes(db, hojeEmBrasilia(agora), (a, aviso) => enviarAviso(a, aviso, chaves));
    console.log(`tarefas diárias: ${r.enviados} lembrete(s) enviado(s), ${r.falhas} falha(s)`);
  } finally {
    await (db as unknown as { $client: { end(o?: { timeout: number }): Promise<void> } }).$client.end({ timeout: 5 });
  }
}
