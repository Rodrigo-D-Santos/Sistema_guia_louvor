// Cria a igreja inicial e o primeiro administrador. Pode rodar mais de uma vez.
// Uso: npm run db:seed   (lê DATABASE_URL_ADMIN, SEED_ADMIN_EMAIL e SEED_ADMIN_NOME do .env.local)
//
// Roda com o usuário DONO do banco porque criar igrejas é operação administrativa.

import { config } from "dotenv";
import { and, eq } from "drizzle-orm";
import { criarDb } from "../lib/db/conexao";
import { igrejas, membros, musicas, user } from "../lib/db/schema";

config({ path: [".env.local", ".env"], quiet: true });

const url = process.env.DATABASE_URL_ADMIN;
const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
const nome = process.env.SEED_ADMIN_NOME?.trim() || "Administrador";
if (!url || !email) {
  console.error("Defina DATABASE_URL_ADMIN e SEED_ADMIN_EMAIL no .env.local.");
  process.exit(1);
}

const db = criarDb(url);

const [igreja] = await db
  .insert(igrejas)
  .values({ slug: "decima-ieq", nome: "Décima IEQ Piraquara" })
  .onConflictDoUpdate({ target: igrejas.slug, set: { nome: "Décima IEQ Piraquara" } })
  .returning();

let [admin] = await db.select().from(user).where(eq(user.email, email));
if (!admin) {
  [admin] = await db
    .insert(user)
    .values({ id: crypto.randomUUID(), name: nome, email, emailVerified: true })
    .returning();
}

const [vinculo] = await db
  .select()
  .from(membros)
  .where(and(eq(membros.igrejaId, igreja.id), eq(membros.usuarioId, admin.id)));
if (!vinculo) {
  await db.insert(membros).values({ igrejaId: igreja.id, usuarioId: admin.id, papel: "administrador" });
}

const existentes = await db.select({ id: musicas.id }).from(musicas).where(eq(musicas.igrejaId, igreja.id)).limit(1);
if (existentes.length === 0) {
  // Exemplos fictícios. As 112 músicas reais entram pela importação da Entrega 1.
  await db.insert(musicas).values([
    { igrejaId: igreja.id, titulo: "Música de exemplo A", artista: "Banda Exemplo", tomOriginal: "D", bpm: 72 },
    { igrejaId: igreja.id, titulo: "Música de exemplo B", artista: "Cantora Exemplo", tomOriginal: "F#m", bpm: 128 },
  ]);
}

console.log(`Igreja "${igreja.nome}" (/${igreja.slug}) pronta. Administrador: ${admin.email}.`);
process.exit(0);
