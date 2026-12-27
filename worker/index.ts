// Entrada do Worker: as páginas continuam com o vinext; aqui só se somam as tarefas agendadas
// (gatilhos em cloudflare.config.ts).

import app from "vinext/server/fetch-handler";
import { manterBancoAtivo } from "../lib/db/atividade";
import { criarDb } from "../lib/db/conexao";
import { executarTarefasDiarias, type AmbienteTarefas } from "../lib/tarefas/diarias";

export * from "vinext/server/fetch-handler";

/** Horário dos lembretes: 12h UTC, 9h em Brasília. Os outros gatilhos só consultam o banco. */
const CRON_DIARIO = "0 12 * * *";

export default {
  ...app,
  async scheduled(evento: { cron: string; scheduledTime: number }, env: AmbienteTarefas) {
    // Se falhar, o erro sobe e a execução aparece como falha no painel da Cloudflare.
    if (evento.cron === CRON_DIARIO) await executarTarefasDiarias(env, new Date(evento.scheduledTime));
    else await manterBancoAtivo(criarDb(env.HYPERDRIVE.connectionString));
  },
};
