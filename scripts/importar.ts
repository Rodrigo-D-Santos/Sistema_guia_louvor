// Importa o inventário de músicas e o histórico de cultos para UMA igreja.
//
// Uso:
//   npm run db:importar -- --igreja decima-ieq --simular   (só mostra o plano e os avisos)
//   npm run db:importar -- --igreja decima-ieq             (grava; pode rodar de novo sem duplicar)
//   npm run db:importar -- --igreja decima-ieq --sql data/privado/importacao.sql
//       (gera um script SQL equivalente, para o SQL Editor do Supabase; não conecta no banco)
//
// Lê de data/privado/ (fora do Git, porque o repositório é público):
//   inventario_musicas.json e historico_cultos.csv  (troque a pasta com --pasta)
// Conecta com DATABASE_URL_ADMIN (dono do banco), como o seed.

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { config } from "dotenv";
import { eq } from "drizzle-orm";
import { criarDb } from "../lib/db/conexao";
import { aplicarImportacao } from "../lib/db/importacao";
import { gerarSqlImportacao } from "../lib/db/importacao-sql";
import { igrejas } from "../lib/db/schema";
import { planejarImportacao, type Inventario } from "../lib/dominio/importacao";

config({ path: [".env.local", ".env"], quiet: true });

const argumento = (nome: string) => {
  const i = process.argv.indexOf(`--${nome}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
};
const slug = argumento("igreja");
const pasta = argumento("pasta") ?? "data/privado";
const simular = process.argv.includes("--simular");

if (!slug) {
  console.error("Informe a igreja: --igreja <slug>");
  process.exit(1);
}

const inventario = JSON.parse(readFileSync(join(pasta, "inventario_musicas.json"), "utf8")) as Inventario;
const historico = readFileSync(join(pasta, "historico_cultos.csv"), "utf8");
const plano = planejarImportacao(inventario, historico);

const partes = plano.musicas.reduce((n, m) => n + m.partes.length, 0);
const itens = plano.cultos.flatMap((c) => c.itens);
console.log(`Plano: ${plano.musicas.length} músicas (${partes} partes), ${plano.cultos.length} cultos (${itens.length} itens, ${itens.filter((i) => !i.musicaChave).length} sem música ligada).`);
if (plano.avisos.length) {
  console.log(`\nAvisos (${plano.avisos.length}):`);
  for (const a of plano.avisos) console.log(`- ${a}`);
}
if (simular) process.exit(0);

const arquivoSql = argumento("sql");
if (arquivoSql) {
  writeFileSync(arquivoSql, gerarSqlImportacao(slug, plano), "utf8");
  console.log(`\nSQL gravado em ${arquivoSql}. Fica fora do Git se estiver em data/privado/.`);
  process.exit(0);
}

const url = process.env.DATABASE_URL_ADMIN;
if (!url) {
  console.error("Defina DATABASE_URL_ADMIN no .env.local.");
  process.exit(1);
}
const db = criarDb(url);
const [igreja] = await db.select().from(igrejas).where(eq(igrejas.slug, slug));
if (!igreja) {
  console.error(`Igreja "${slug}" não encontrada.`);
  process.exit(1);
}
const r = await aplicarImportacao(db, igreja.id, plano);
console.log(`\n${igreja.nome}: ${r.musicasNovas} músicas novas (${r.musicasExistentes} já existiam), ${r.partesNovas} partes, ${r.cultosNovos} cultos novos (${r.cultosExistentes} já existiam), ${r.itensNovos} itens de culto.`);
process.exit(0);
