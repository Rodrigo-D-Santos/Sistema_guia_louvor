// Convites para entrar na equipe num Postgres real (mesmo banco descartável dos outros testes).

import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { criarDb, type Db } from "../lib/db/conexao";
import { contextoPorSlug, igrejasDoUsuario, type ContextoIgreja } from "../lib/db/contexto";
import { aceitarConvite, cancelarConvite, convitesPendentes, criarConvite, verConvite } from "../lib/db/convites";
import { minhaPessoa } from "../lib/db/escalas";
import { criarPessoa, listarPessoas } from "../lib/db/pessoas";
import { convites, igrejas, membros, user } from "../lib/db/schema";
import { codigoDoCookie, gerarCodigoConvite, hashCodigoConvite } from "../lib/dominio/convite";
import { SemPermissao } from "../lib/dominio/permissoes";

const urlAdmin = process.env.TEST_DATABASE_URL_ADMIN;
const SENHA_APP = process.env.TEST_APP_SENHA ?? "senha-dos-testes";
const banco = urlAdmin ? new URL(urlAdmin) : null;
const seguro = banco !== null && banco.pathname.replace("/", "").endsWith("_teste");

describe("código do convite", () => {
  it("gera códigos de 32 caracteres e lê do cookie só o formato certo", async () => {
    const c = gerarCodigoConvite();
    expect(c).toMatch(/^[A-Za-z0-9_-]{32}$/);
    expect(gerarCodigoConvite()).not.toBe(c);
    expect(await hashCodigoConvite(c)).toMatch(/^[0-9a-f]{64}$/);
    expect(codigoDoCookie(`a=1; louvor_convite=${c}; b=2`)).toBe(c);
    expect(codigoDoCookie("louvor_convite=curto")).toBeNull();
    expect(codigoDoCookie(undefined)).toBeNull();
  });
});

describe.skipIf(!seguro)("convites (Postgres real)", () => {
  let admin: Db;
  let app: Db;
  let dono: ContextoIgreja;
  let lider: ContextoIgreja;
  let outra: ContextoIgreja;

  beforeAll(async () => {
    admin = criarDb(urlAdmin!);
    await admin.execute(sql`drop schema if exists public cascade`);
    await admin.execute(sql`drop schema if exists drizzle cascade`);
    await admin.execute(sql`create schema public`);
    await migrate(admin, { migrationsFolder: "drizzle" });
    await admin.execute(sql.raw(`alter role tomguia_app with login password '${SENHA_APP}'`));
    const urlApp = new URL(urlAdmin!);
    urlApp.username = "tomguia_app";
    urlApp.password = SENHA_APP;
    app = criarDb(urlApp.toString());

    const [a, b] = await admin.insert(igrejas).values([
      { slug: "igreja-a", nome: "Igreja A" },
      { slug: "igreja-b", nome: "Igreja B" },
    ]).returning();
    await admin.insert(user).values([
      { id: "ana", name: "Ana", email: "ana@exemplo.com" },
      { id: "lia", name: "Lia", email: "lia@exemplo.com" },
      { id: "bruno", name: "Bruno", email: "bruno@exemplo.com" },
      { id: "novo", name: "Marcos Silva", email: "novo@exemplo.com" },
      { id: "outro", name: "Outro", email: "outro@exemplo.com" },
    ]);
    await admin.insert(membros).values([
      { igrejaId: a.id, usuarioId: "ana", papel: "administrador" },
      { igrejaId: a.id, usuarioId: "lia", papel: "lider" },
      { igrejaId: b.id, usuarioId: "bruno", papel: "administrador" },
    ]);
    dono = (await contextoPorSlug(app, "ana", "igreja-a"))!;
    lider = (await contextoPorSlug(app, "lia", "igreja-a"))!;
    outra = (await contextoPorSlug(app, "bruno", "igreja-b"))!;
  });

  afterAll(async () => {
    await (admin as unknown as { $client: { end(): Promise<void> } })?.$client.end();
    await (app as unknown as { $client: { end(): Promise<void> } })?.$client.end();
  });

  it("só quem administra convida", async () => {
    await expect(criarConvite(app, lider, { papel: "musico" })).rejects.toBeInstanceOf(SemPermissao);
  });

  it("convite liga a pessoa já cadastrada, dá o papel e vale uma vez", async () => {
    const marcos = await criarPessoa(app, dono, "Marcos");
    const codigo = await criarConvite(app, dono, { papel: "musico", pessoaId: marcos.id });
    const [linha] = await admin.select().from(convites);
    expect(linha.codigoHash).toBe(await hashCodigoConvite(codigo));
    expect(linha.codigoHash).not.toContain(codigo);

    expect(await verConvite(app, codigo)).toEqual({ igrejaNome: "Igreja A", igrejaSlug: "igreja-a", papel: "musico", pessoaNome: "Marcos" });
    expect((await convitesPendentes(app, dono)).map((c) => c.pessoaNome)).toEqual(["Marcos"]);

    expect(await aceitarConvite(app, "novo", codigo)).toBe("igreja-a");
    expect(await igrejasDoUsuario(app, "novo")).toMatchObject([{ slug: "igreja-a", papel: "musico" }]);
    const ctxNovo = (await contextoPorSlug(app, "novo", "igreja-a"))!;
    expect((await minhaPessoa(app, ctxNovo))?.id).toBe(marcos.id);
    // Sem pessoa duplicada com o nome da conta Google.
    expect((await listarPessoas(app, dono)).filter((p) => p.usuarioId === "novo")).toHaveLength(1);

    expect(await verConvite(app, codigo)).toBeNull();
    expect(await aceitarConvite(app, "outro", codigo)).toBeNull();
    expect(await igrejasDoUsuario(app, "outro")).toEqual([]);
    expect(await convitesPendentes(app, dono)).toEqual([]);
  });

  it("convite vencido, cancelado ou com código errado não vale", async () => {
    const vencido = await criarConvite(app, dono, { papel: "cantor" });
    await admin.execute(sql`update convites set expira_em = now() - interval '1 minute' where usado_em is null`);
    expect(await verConvite(app, vencido)).toBeNull();
    expect(await aceitarConvite(app, "outro", vencido)).toBeNull();

    const cancelado = await criarConvite(app, dono, { papel: "cantor" });
    const [pendente] = await convitesPendentes(app, dono);
    await cancelarConvite(app, outra, pendente.id); // outra igreja: não apaga
    expect(await verConvite(app, cancelado)).not.toBeNull();
    await cancelarConvite(app, dono, pendente.id);
    expect(await verConvite(app, cancelado)).toBeNull();

    expect(await verConvite(app, "x".repeat(32))).toBeNull();
    expect(await aceitarConvite(app, "outro", "nao-e-codigo")).toBeNull();
  });

  it("outra igreja não vê os convites desta", async () => {
    await criarConvite(app, dono, { papel: "leitor" });
    expect(await convitesPendentes(app, outra)).toEqual([]);
  });
});
