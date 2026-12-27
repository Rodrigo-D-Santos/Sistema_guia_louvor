// Entrada do Worker: as páginas continuam com o vinext; aqui só entra a rotina diária.

import paginas from "vinext/server/fetch-handler";
import { executarTarefasDiarias, type AmbienteTarefas } from "../lib/tarefas/diarias";

export * from "vinext/server/fetch-handler";

/** O mesmo horário de cloudflare.config.ts: 12h UTC, 9h em Brasília. */
const CRON_DIARIO = "0 12 * * *";

export default {
  ...paginas,
  async scheduled(evento: { cron: string; scheduledTime: number }, env: AmbienteTarefas) {
    if (evento.cron !== CRON_DIARIO) return;
    await executarTarefasDiarias(env, new Date(evento.scheduledTime));
  },
};
