// Gera as chaves dos avisos no celular (VAPID) e guarda como segredo do Worker, sem mostrar na
// tela nem gravar em arquivo. Rodar UMA vez: trocar as chaves desliga os avisos de todo mundo.
//
//   npm run avisos:chaves             grava AVISOS_CHAVES no Worker (precisa de `npx cf auth login`)
//   npm run avisos:chaves -- --local  só imprime, para colar no .env.local de desenvolvimento

import { spawnSync } from "node:child_process";
import { generateKeyPairSync } from "node:crypto";

const WORKER = "tomguia";
const NOME = "AVISOS_CHAVES";
// Chama o cf pelo próprio Node (sem shell), igual no Windows e no Linux. A saída é capturada para
// o valor do segredo nunca aparecer no terminal, nem em mensagem de erro.
const cf = (...args: string[]) =>
  spawnSync(process.execPath, ["node_modules/cf/bin/cf", "workers", "secrets", ...args, "--worker", WORKER], { encoding: "utf8" });

const { privateKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
const { x, y, d } = privateKey.export({ format: "jwk" });
const publica = Buffer.concat([Buffer.from([4]), Buffer.from(x!, "base64url"), Buffer.from(y!, "base64url")]).toString("base64url");
const segredo = `${publica}.${d}`;

if (process.argv.includes("--local")) {
  console.log(`AVISOS_CHAVES=${segredo}`);
} else {
  const lista = cf("list");
  if (lista.status !== 0) {
    console.error("Não consegui ler os segredos do Worker. Entre na conta com: npx cf auth login");
    process.exit(1);
  }
  if (lista.stdout.includes(NOME)) {
    console.log(`${NOME} já existe no Worker: nada a fazer. Trocar as chaves desligaria os avisos de todos.`);
    process.exit(0);
  }
  if (cf("update", NOME, "--type", "secret_text", "--text", segredo).status !== 0) {
    console.error(`A Cloudflare não aceitou o segredo ${NOME}. Nada foi gravado.`);
    process.exit(1);
  }
  console.log(`✓ ${NOME} gravado no Worker ${WORKER}.`);
}
