// Entrada do Worker: as páginas continuam com o vinext; aqui só se soma a tarefa agendada
// (gatilho em cloudflare.config.ts).

import app from "vinext/server/fetch-handler";
import { manterBancoAtivo } from "../lib/db/atividade";
import { criarDb } from "../lib/db/conexao";

export * from "vinext/server/fetch-handler";

export default {
  ...app,
  async scheduled(_evento: unknown, env: { HYPERDRIVE: { connectionString: string } }) {
    // Se falhar, o erro sobe e a execução aparece como falha no painel da Cloudflare.
    await manterBancoAtivo(criarDb(env.HYPERDRIVE.connectionString));
  },
};
