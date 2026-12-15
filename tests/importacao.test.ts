// Importação do inventário e do histórico: regras puras (sempre rodam) e
// gravação num Postgres real (precisa de TEST_DATABASE_URL_ADMIN, como em
// isolamento.test.ts). Dados 100% fictícios: os reais ficam fora do Git.

import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { criarDb, type Db } from "../lib/db/conexao";
import { contextoPorSlug, naIgreja, type ContextoIgreja } from "../lib/db/contexto";
import { aplicarImportacao } from "../lib/db/importacao";
import { gerarSqlImportacao } from "../lib/db/importacao-sql";
import { cultoItens, cultos, igrejas, membros, musicaPartes, musicas, user } from "../lib/db/schema";
import {
  interpretarCompassoBpm,
  lerCsv,
  planejarImportacao,
  type Inventario,
} from "../lib/dominio/importacao";

const GRAUS = ["| 1 - (1b7) | 4 |", "| 4m | 3 - 6 | 2M7 - 5 | 1 |", "| 1 - ♭7 | 4/3 - ♭7 |  repete", "(Na volta)"];

const inventario: Inventario = {
  musicas: [
    {
      ordem: 1,
      titulo_atual: "Canção Alfa (Tom original Eb - Mi bemol)",
      nome: "Canção Alfa",
      artista: "",
      artista_sugerido: "Banda Fictícia",
      tom_original: "Eb",
      tons_de_quem_canta: ["Vamos tocar em D - Ré (Cantor X)"],
      compasso_bpm: "(6/8 - 139 BPM)",
      notas_sob_titulo: ["<https://exemplo.com/alfa>"],
      cultos_com_cifra: ["2026-01-04"],
      partes: [
        { titulo: "Primeira parte (verso fictício)", graus: GRAUS },
        { titulo: "Segunda parte", graus: ["| 6m | 4 | 1 | 5 |"] },
      ],
    },
    {
      ordem: 2,
      titulo_atual: "Canção Beta - Autor Um (Tom original G - Sol)",
      nome: "Canção Beta",
      artista: "Autor Um",
      tom_original: "G",
      cultos_com_cifra: ["2026-01-04"],
      partes: [{ titulo: "Música toda", graus: ["| 1 | 5 |"] }],
    },
    {
      ordem: 3,
      titulo_atual: "Canção Beta - Autor Dois (Tom original A - Lá)",
      nome: "Canção Beta",
      artista: "Autor Dois",
      tom_original: "A",
      cultos_com_cifra: ["2026-01-11"],
      partes: [{ titulo: "Música toda", graus: ["| 1 | 4 |"] }],
    },
    {
      ordem: 4,
      titulo_atual: "Canção Beta - Autor Dois (Tom original A - Lá)",
      nome: "Canção Beta",
      artista: "Autor Dois",
      tom_original: "A",
      problemas: ["DUPLICADA (igual à da linha 3)"],
      partes: [{ titulo: "Música toda", graus: ["| 1 | 4 |"] }],
    },
  ],
};

const historico = [
  "data,documento,link,ocasiao,musicas_com_cifra,setlist_escrito,padrao_formatacao,observacoes",
  '2026-01-04,Culto 04-01,https://exemplo.com/doc1,Ceia,"Canção Alfa ; Canção Beta ; Fora do Inventário","Canção Beta (Autor Um); Canção Alfa",novo,"Obs com, vírgula"',
  "2026-01-11,Culto 11-01,https://exemplo.com/doc2,,Canção Beta ; Canção Beta - Autor Um,,novo,",
].join("\n");

describe("plano de importação", () => {
  const plano = planejarImportacao(inventario, historico);
  const alfa = plano.musicas[0];

  it("preserva a cifra em graus exatamente como escrita", () => {
    expect(alfa.partes[0].conteudo).toBe(GRAUS.join("\n"));
    expect(alfa.partes.map((p) => p.ordem)).toEqual([1, 2]);
  });

  it("ignora a entrada marcada como DUPLICADA e avisa", () => {
    expect(plano.musicas).toHaveLength(3);
    expect(plano.avisos.some((a) => a.includes("DUPLICADA"))).toBe(true);
  });

  it("lê tom, compasso, BPM, artista e observações", () => {
    expect(alfa).toMatchObject({
      titulo: "Canção Alfa",
      artista: "Banda Fictícia",
      tomOriginal: "Eb",
      compasso: "6/8",
      bpm: 139,
      observacoes: "Vamos tocar em D - Ré (Cantor X)\nhttps://exemplo.com/alfa",
    });
    expect(interpretarCompassoBpm("")).toEqual({ compasso: null, bpm: null });
    expect(interpretarCompassoBpm("(4/4)")).toEqual({ compasso: "4/4", bpm: null });
  });

  it("gera chaves estáveis (mesma entrada, mesmas chaves)", () => {
    const outra = planejarImportacao(inventario, historico);
    expect(outra.musicas.map((m) => m.chave)).toEqual(plano.musicas.map((m) => m.chave));
    expect(outra.cultos.map((c) => c.chave)).toEqual(plano.cultos.map((c) => c.chave));
  });

  it("lê CSV com aspas e vírgula dentro do campo", () => {
    expect(lerCsv('a,b\n"x, y","com ""aspas"""\n')).toEqual([{ a: "x, y", b: 'com "aspas"' }]);
    expect(plano.cultos[0].observacoes).toBe("Obs com, vírgula");
  });

  it("liga itens só quando a correspondência é única", () => {
    const [c1, c2] = plano.cultos;
    const chave = (titulo: string, c = c1, fonte = "cifra") =>
      c.itens.find((i) => i.tituloRegistrado === titulo && i.fonte === fonte)?.musicaChave;
    expect(chave("Canção Alfa")).toBe(alfa.chave);
    // Duas "Canção Beta": desempata pela data em que a cifra apareceu.
    expect(chave("Canção Beta")).toBe(plano.musicas[1].chave);
    expect(chave("Canção Beta", c2)).toBe(plano.musicas[2].chave);
    // "Nome - Artista" e "Nome (Artista)" também identificam a versão.
    expect(chave("Canção Beta - Autor Um", c2)).toBe(plano.musicas[1].chave);
    expect(chave("Canção Beta (Autor Um)", c1, "setlist")).toBe(plano.musicas[1].chave);
    expect(chave("Fora do Inventário")).toBeNull();
  });

  it("mantém a ordem do setlist escrito separada da lista de cifras", () => {
    const setlist = plano.cultos[0].itens.filter((i) => i.fonte === "setlist");
    expect(setlist.map((i) => [i.posicao, i.tituloRegistrado])).toEqual([
      [1, "Canção Beta (Autor Um)"],
      [2, "Canção Alfa"],
    ]);
  });
});

const urlAdmin = process.env.TEST_DATABASE_URL_ADMIN;
const SENHA_APP = process.env.TEST_APP_SENHA ?? "senha-dos-testes";
const banco = urlAdmin ? new URL(urlAdmin) : null;
const seguro = banco !== null && banco.pathname.replace("/", "").endsWith("_teste");

describe.skipIf(!seguro)("gravação da importação (Postgres real)", () => {
  let admin: Db;
  let app: Db;
  let idA: string;
  let idB: string;
  let ctxA: ContextoIgreja;
  let ctxB: ContextoIgreja;
  const plano = planejarImportacao(inventario, historico);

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

    const [a, b] = await admin
      .insert(igrejas)
      .values([{ slug: "igreja-a", nome: "Igreja A" }, { slug: "igreja-b", nome: "Igreja B" }])
      .returning();
    idA = a.id;
    idB = b.id;
    await admin.insert(user).values([
      { id: "ana", name: "Ana", email: "ana@exemplo.com" },
      { id: "bruno", name: "Bruno", email: "bruno@exemplo.com" },
    ]);
    await admin.insert(membros).values([
      { igrejaId: idA, usuarioId: "ana", papel: "administrador" },
      { igrejaId: idB, usuarioId: "bruno", papel: "administrador" },
    ]);
    ctxA = (await contextoPorSlug(app, "ana", "igreja-a"))!;
    ctxB = (await contextoPorSlug(app, "bruno", "igreja-b"))!;
  });

  afterAll(async () => {
    await (admin as unknown as { $client: { end(): Promise<void> } })?.$client.end();
    await (app as unknown as { $client: { end(): Promise<void> } })?.$client.end();
  });

  it("grava tudo na primeira vez e nada na segunda (idempotente)", async () => {
    const primeira = await aplicarImportacao(admin, idA, plano);
    expect(primeira).toMatchObject({ musicasNovas: 3, partesNovas: 4, cultosNovos: 2, itensNovos: 7, itensSemMusica: 1 });
    const segunda = await aplicarImportacao(admin, idA, plano);
    expect(segunda).toMatchObject({ musicasNovas: 0, musicasExistentes: 3, partesNovas: 0, cultosNovos: 0, itensNovos: 0 });
    const [{ n }] = await admin.execute<{ n: number }>(sql`select count(*)::int as n from musica_partes`);
    expect(n).toBe(4);
  });

  it("não desfaz edições feitas depois no app", async () => {
    await naIgreja(app, ctxA, (tx) => tx.update(musicas).set({ bpm: 90 }).where(sql`titulo = 'Canção Alfa'`));
    await aplicarImportacao(admin, idA, plano);
    const [alfa] = await naIgreja(app, ctxA, (tx) => tx.select().from(musicas).where(sql`titulo = 'Canção Alfa'`));
    expect(alfa.bpm).toBe(90);
  });

  it("guarda os graus byte a byte", async () => {
    const [parte] = await naIgreja(app, ctxA, (tx) => tx.select().from(musicaPartes).where(sql`titulo like 'Primeira%'`));
    expect(parte.conteudo).toBe(GRAUS.join("\n"));
  });

  it("importar na igreja B não toca a igreja A, e cada uma vê só o seu", async () => {
    await aplicarImportacao(admin, idB, plano);
    for (const [ctx, outra] of [[ctxA, idB], [ctxB, idA]] as const) {
      for (const tabela of [musicas, musicaPartes, cultos, cultoItens]) {
        const linhas = await naIgreja(app, ctx, (tx) => tx.select({ igrejaId: tabela.igrejaId }).from(tabela));
        expect(linhas.length).toBeGreaterThan(0);
        expect(linhas.every((l) => l.igrejaId === ctx.igrejaId && l.igrejaId !== outra)).toBe(true);
      }
    }
  });

  it("sem contexto, a aplicação não enxerga partes, cultos nem itens", async () => {
    expect(await app.select().from(musicaPartes)).toEqual([]);
    expect(await app.select().from(cultos)).toEqual([]);
    expect(await app.select().from(cultoItens)).toEqual([]);
  });

  it("item de culto não pode apontar para música de outra igreja", async () => {
    const [culto] = await admin.select().from(cultos).where(sql`igreja_id = ${idA}`).limit(1);
    const [daB] = await admin.select().from(musicas).where(sql`igreja_id = ${idB}`).limit(1);
    // Nem o dono do banco consegue: a chave estrangeira composta exige a mesma igreja.
    await expect(
      admin.insert(cultoItens).values({ igrejaId: idA, cultoId: culto.id, fonte: "setlist", posicao: 99, musicaId: daB.id, tituloRegistrado: "x" }),
    ).rejects.toThrow();
  });

  it("não grava culto de outra igreja dentro do próprio contexto", async () => {
    await expect(
      naIgreja(app, ctxA, (tx) => tx.insert(cultos).values({ igrejaId: idB, data: "2026-02-01", nome: "Invasão" })),
    ).rejects.toThrow();
  });

  it("o script SQL gerado faz o mesmo e também é idempotente", async () => {
    const [c] = await admin.insert(igrejas).values({ slug: "igreja-c", nome: "Igreja C" }).returning();
    const cliente = (admin as unknown as { $client: { unsafe(q: string): Promise<unknown> } }).$client;
    const contar = async () => {
      const [r] = await admin.execute<{ m: number; p: number; c: number; i: number; ligados: number }>(sql`
        select (select count(*)::int from musicas where igreja_id = ${c.id}) as m,
               (select count(*)::int from musica_partes where igreja_id = ${c.id}) as p,
               (select count(*)::int from cultos where igreja_id = ${c.id}) as c,
               (select count(*)::int from culto_itens where igreja_id = ${c.id}) as i,
               (select count(*)::int from culto_itens where igreja_id = ${c.id} and musica_id is not null) as ligados`);
      return r;
    };
    const script = gerarSqlImportacao("igreja-c", plano);
    await cliente.unsafe(script);
    expect(await contar()).toEqual({ m: 3, p: 4, c: 2, i: 7, ligados: 6 });
    await cliente.unsafe(script);
    expect(await contar()).toEqual({ m: 3, p: 4, c: 2, i: 7, ligados: 6 });
    const [parte] = await admin.select().from(musicaPartes).where(sql`igreja_id = ${c.id} and titulo like 'Primeira%'`);
    expect(parte.conteudo).toBe(GRAUS.join("\n"));
    expect(() => gerarSqlImportacao("x'; drop table musicas; --", plano)).toThrow();
  });
});
