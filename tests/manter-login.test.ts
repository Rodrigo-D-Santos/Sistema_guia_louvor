// A pessoa entra uma vez e continua conectada: renovação da sessão e telas guardadas no aparelho.

import { createHmac } from "node:crypto";
import { runInNewContext } from "node:vm";
import { eq, sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { beforeAll, describe, expect, it } from "vitest";
import { GET } from "../app/sw.js/route";
import { criarAuth } from "../lib/auth";
import { criarDb, type Db } from "../lib/db/conexao";
import { session, user } from "../lib/db/schema";

const ORIGEM = "https://louvor.example";
const DIA = 24 * 60 * 60 * 1000;

const urlAdmin = process.env.TEST_DATABASE_URL_ADMIN;
const seguro = Boolean(urlAdmin && new URL(urlAdmin).pathname.endsWith("_teste"));

describe.skipIf(!seguro)("renovação da sessão (Postgres real)", () => {
  const segredo = "segredo-ficticio-apenas-para-o-teste-de-sessao";
  const token = "token-ficticio";
  const cookie = `__Secure-better-auth.session_token=${encodeURIComponent(
    `${token}.${createHmac("sha256", segredo).update(token).digest("base64")}`,
  )}`;
  let db: Db;
  let auth: ReturnType<typeof criarAuth>;

  beforeAll(async () => {
    db = criarDb(urlAdmin!);
    await db.execute(sql`drop schema if exists public cascade`);
    await db.execute(sql`drop schema if exists drizzle cascade`);
    await db.execute(sql`create schema public`);
    await migrate(db, { migrationsFolder: "drizzle" });
    await db.insert(user).values({ id: "ana", name: "Ana", email: "ana@exemplo.com" });
    // Sessão criada antes desta mudança: 7 dias de validade, faltando 5.
    await db.insert(session).values({ id: "s1", token, userId: "ana", expiresAt: new Date(Date.now() + 5 * DIA) });
    auth = criarAuth(db, { baseURL: ORIGEM, secret: segredo, linkMagicoLocal: false });
  });

  const diasNoBanco = async () => {
    const [s] = await db.select().from(session).where(eq(session.token, token));
    return Math.round((s.expiresAt.getTime() - Date.now()) / DIA);
  };

  it("montar uma página não mexe na validade", async () => {
    const lida = await auth.api.getSession({ headers: new Headers({ cookie }), query: { disableRefresh: true } });
    expect(lida?.user.id).toBe("ana");
    expect(await diasNoBanco()).toBe(5);
  });

  it("a rota de login renova o banco e o cookie juntos, por um ano", async () => {
    const r = await auth.handler(new Request(`${ORIGEM}/api/auth/get-session`, { headers: { cookie } }));
    expect(r.status).toBe(200);
    expect(r.headers.get("set-cookie")).toMatch(/session_token=[^;]+;.*Max-Age=31536000/i);
    expect(await diasNoBanco()).toBe(365);
  });
});

describe("telas guardadas no aparelho", () => {
  type Rede = (url: string) => Promise<Response>;

  /** Roda o service worker de verdade, com um cache em memória e a rede que o teste escolher. */
  async function aparelho(guardadas: Record<string, string> = {}) {
    const itens = new Map(Object.entries(guardadas).map(([c, t]) => [ORIGEM + c, new Response(t)]));
    const cache = {
      match: async (chave: string) => itens.get(chave)?.clone(),
      put: async (chave: string, r: Response) => void itens.set(chave, r),
      keys: async () => [...itens.keys()].map((url) => ({ url })),
      delete: async (p: { url: string }) => itens.delete(p.url),
    };
    const ouvintes: Record<string, (e: unknown) => void> = {};
    let rede: Rede = async () => { throw new Error("sem rede"); };
    runInNewContext(await GET().text(), {
      self: {
        location: new URL(ORIGEM),
        clients: { claim: async () => {} },
        skipWaiting: async () => {},
        addEventListener: (nome: string, fn: (e: unknown) => void) => { ouvintes[nome] = fn; },
      },
      caches: { open: async () => cache, keys: async () => [], delete: async () => true },
      fetch: (p: { url: string }) => rede(p.url),
      // A espera de 4 s vira 5 ms.
      setTimeout: (fn: () => void) => setTimeout(fn, 5),
      clearTimeout, URL, Response, Promise, Error,
    });
    return {
      guardadas: () => [...itens.keys()].map((u) => u.slice(ORIGEM.length)),
      ativar: async () => {
        let fim: Promise<unknown> = Promise.resolve();
        ouvintes.activate({ waitUntil: (p: Promise<unknown>) => { fim = p; } });
        await fim;
      },
      abrir: async (caminho: string, comRede: Rede) => {
        rede = comRede;
        let resposta: Promise<Response> | undefined;
        ouvintes.fetch({
          request: { url: ORIGEM + caminho, method: "GET", mode: "navigate" },
          respondWith: (r: Promise<Response>) => { resposta = r; },
        });
        return (await resposta)!;
      },
    };
  }

  const responde = (texto: string, ms = 0): Rede => () =>
    new Promise((ok) => setTimeout(() => {
      const r = new Response(texto);
      Object.defineProperty(r, "type", { value: "basic" });
      ok(r);
    }, ms));
  const semRede: Rede = async () => { throw new Error("sem rede"); };

  it("guarda os cultos, mas nunca as telas de quem não entrou", async () => {
    const a = await aparelho();
    for (const c of ["/", "/entrar", "/entrar?error=x", "/convite/abc", "/igreja/cultos"]) await a.abrir(c, responde("ok"));
    expect(a.guardadas()).toEqual(["/igreja/cultos"]);
  });

  it("ao atualizar, apaga a tela de entrada antiga e mantém os cultos", async () => {
    const a = await aparelho({ "/": "Entrar", "/entrar": "Entrar", "/igreja/cultos": "Cultos", "/entrarei/cultos": "Outra" });
    await a.ativar();
    expect(a.guardadas()).toEqual(["/igreja/cultos", "/entrarei/cultos"]);
  });

  it.each([["sem rede", semRede], ["rede lenta", responde("início", 60)]])("abrir o app com %s leva aos cultos guardados", async (_, rede) => {
    const a = await aparelho({ "/igreja/cultos/1": "Culto", "/igreja/cultos": "Cultos" });
    const r = await a.abrir("/", rede);
    expect(r.status).toBe(302);
    expect(r.headers.get("location")).toBe(`${ORIGEM}/igreja/cultos`);
  });

  it("sem nada guardado, espera a rede lenta e só avisa quando não há rede", async () => {
    const a = await aparelho();
    expect(await (await a.abrir("/", responde("início", 60))).text()).toBe("início");
    expect((await a.abrir("/", semRede)).status).toBe(503);
  });
});
