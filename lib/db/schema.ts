// Schema do banco (Drizzle). Fonte de verdade das tabelas; as migrações em
// drizzle/ são geradas a partir daqui (npm run db:gerar) e revisadas à mão.
//
// Dois grupos:
//  1. Login (Better Auth): user, session, account, verification. Não pertencem
//     a uma igreja: uma pessoa pode participar de várias.
//  2. Domínio do louvor: toda tabela tem igreja_id e é protegida por RLS
//     (políticas em drizzle/0001_rls.sql). Ver docs/decisoes/ADR-0004.

import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  foreignKey,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

// ---------------------------------------------------------------------------
// 1. Login (Better Auth). Nomes das propriedades seguem o que a biblioteca
//    espera; colunas em snake_case.
// ---------------------------------------------------------------------------

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [index("session_user_id_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("account_user_id_idx").on(t.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("verification_identifier_idx").on(t.identifier)],
);

// ---------------------------------------------------------------------------
// 2. Igrejas e membros
// ---------------------------------------------------------------------------

export const igrejas = pgTable("igrejas", {
  id: uuid("id").primaryKey().defaultRandom(),
  // Usado na URL: /decima-ieq/musicas
  slug: text("slug").notNull().unique(),
  nome: text("nome").notNull(),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
});

// Papéis da ADR-0004. "leitor" existe no modelo, sem prioridade nas telas.
export const papel = pgEnum("papel", ["administrador", "lider", "musico", "cantor", "leitor"]);

export const membros = pgTable(
  "membros",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    igrejaId: uuid("igreja_id")
      .notNull()
      .references(() => igrejas.id, { onDelete: "cascade" }),
    usuarioId: text("usuario_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    papel: papel("papel").notNull(),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("membros_igreja_usuario_uq").on(t.igrejaId, t.usuarioId),
    index("membros_usuario_idx").on(t.usuarioId),
  ],
);

// ---------------------------------------------------------------------------
// 3. Repertório (primeira tabela de domínio; as demais entram na Entrega 1)
// ---------------------------------------------------------------------------

// Situação do arranjo (RF-11): o repertório do culto pode sair antes de tudo estar tirado.
export const situacaoMusica = pgEnum("situacao_musica", ["nao_tirada", "em_andamento", "tirada", "revisada"]);

export const musicas = pgTable(
  "musicas",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    igrejaId: uuid("igreja_id")
      .notNull()
      .default(sql`(current_setting('app.igreja_id', true))::uuid`)
      .references(() => igrejas.id, { onDelete: "cascade" }),
    titulo: text("titulo").notNull(),
    artista: text("artista"),
    // Grafia preservada como digitada (ex.: "C#", "Db", "Em"). Ver RN-07.
    tomOriginal: text("tom_original"),
    bpm: integer("bpm"),
    situacao: situacaoMusica("situacao").notNull().default("nao_tirada"),
    situacaoEm: timestamp("situacao_em", { withTimezone: true }),
    situacaoPor: text("situacao_por").references(() => user.id, { onDelete: "set null" }),
    // Ex.: "4/4", "6/8". Texto livre, como veio da fonte.
    compasso: text("compasso"),
    // Notas que ainda não têm lugar próprio no modelo (tons de quem canta,
    // links de referência), guardadas como escritas na fonte.
    observacoes: text("observacoes"),
    // Letra completa e cifra tradicional (acordes sobre a letra), coladas pela equipe para
    // uso interno da igreja. tomCifra diz em que tom a cifra foi escrita (base da transposição).
    letra: text("letra"),
    // De onde veio a letra quando foi puxada automaticamente ("LRCLIB"); null = digitada ou revisada pela equipe.
    letraFonte: text("letra_fonte"),
    cifra: text("cifra"),
    tomCifra: text("tom_cifra"),
    // Referências externas: só links, nada é copiado desses sites.
    linkVideo: text("link_video"),
    linkAudio: text("link_audio"),
    linkCifra: text("link_cifra"),
    // Links da versão que a igreja canta (planilha antiga do Rodrigo e cadastro manual).
    linkSpotify: text("link_spotify"),
    linkLetra: text("link_letra"),
    // "animada" ou "lenta": ajuda a escolher músicas para o momento do culto.
    clima: text("clima"),
    // Etiquetas livres da igreja (RF-23): temas como "cruz", "Espírito Santo", "ceia". Minúsculas.
    temas: text("temas").array().notNull().default(sql`'{}'::text[]`),
    // Mapa da música na ordem tocada (RF-14), ex.: "Intro · V1 · Pré · Refrão · V2 · Refrão 2x · Ponte · Final".
    mapa: text("mapa"),
    // Apoio ao VS, nível 1 (RF-30): "click 4 tempos", "pad no tom", "VS entra no refrão".
    notasVs: text("notas_vs"),
    capaUrl: text("capa_url"),
    // Identifica a origem de um registro importado, para que a importação
    // possa rodar de novo sem duplicar. Nulo para músicas criadas no app.
    chaveImportacao: text("chave_importacao"),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
    criadoPor: text("criado_por").references(() => user.id, { onDelete: "set null" }),
  },
  (t) => [
    index("musicas_igreja_titulo_idx").on(t.igrejaId, t.titulo),
    // Alvo das chaves estrangeiras compostas: garante que uma parte ou um item
    // de culto só aponte para música da MESMA igreja.
    uniqueIndex("musicas_igreja_id_uq").on(t.igrejaId, t.id),
    uniqueIndex("musicas_importacao_uq").on(t.igrejaId, t.chaveImportacao),
  ],
);

// Partes de uma música ("Primeira parte", "Refrão"...) com a cifra em graus.
// O conteúdo é guardado exatamente como escrito (uma linha por compasso/frase);
// nenhuma conversão de graus acontece no banco (ADR-0005).
export const musicaPartes = pgTable(
  "musica_partes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    igrejaId: uuid("igreja_id")
      .notNull()
      .default(sql`(current_setting('app.igreja_id', true))::uuid`)
      .references(() => igrejas.id, { onDelete: "cascade" }),
    musicaId: uuid("musica_id").notNull(),
    ordem: integer("ordem").notNull(),
    titulo: text("titulo").notNull(),
    conteudo: text("conteudo").notNull(),
  },
  (t) => [
    foreignKey({
      name: "musica_partes_musica_fk",
      columns: [t.igrejaId, t.musicaId],
      foreignColumns: [musicas.igrejaId, musicas.id],
    }).onDelete("cascade"),
    uniqueIndex("musica_partes_ordem_uq").on(t.musicaId, t.ordem),
  ],
);

// Um culto (ou ocasião) numa data. "nome" é o título do documento de origem
// ou o dado pelo líder; "ocasiao" é o motivo (Ceia, Primícias...).
export const cultos = pgTable(
  "cultos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    igrejaId: uuid("igreja_id")
      .notNull()
      .default(sql`(current_setting('app.igreja_id', true))::uuid`)
      .references(() => igrejas.id, { onDelete: "cascade" }),
    data: date("data").notNull(),
    nome: text("nome").notNull(),
    ocasiao: text("ocasiao"),
    observacoes: text("observacoes"),
    linkDocumento: text("link_documento"),
    arquivadoEm: timestamp("arquivado_em", { withTimezone: true }),
    // Quem está à frente do louvor neste culto (RF-27).
    responsavelId: uuid("responsavel_id"),
    // Culto encerrado (RF-16): a ordem e os tons ficam congelados como histórico.
    encerradoEm: timestamp("encerrado_em", { withTimezone: true }),
    encerradoPor: text("encerrado_por").references(() => user.id, { onDelete: "set null" }),
    chaveImportacao: text("chave_importacao"),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    foreignKey({
      name: "cultos_responsavel_fk",
      columns: [t.igrejaId, t.responsavelId],
      foreignColumns: [pessoas.igrejaId, pessoas.id],
    }),
    index("cultos_igreja_data_idx").on(t.igrejaId, t.data),
    uniqueIndex("cultos_igreja_id_uq").on(t.igrejaId, t.id),
    uniqueIndex("cultos_importacao_uq").on(t.igrejaId, t.chaveImportacao),
  ],
);

// De onde vem a lista de músicas de um culto:
// - "setlist": ordem escrita do culto (o que se planejou tocar, na ordem);
// - "cifra": músicas cuja cifra estava no documento do culto (ordem do documento).
export const fonteItemCulto = pgEnum("fonte_item_culto", ["setlist", "cifra"]);

// Pessoas da equipe de uma igreja (quem canta, por enquanto). Não exigem conta no app:
// o cantor pode nunca entrar no sistema. usuarioId liga à conta quando existir.
export const pessoas = pgTable(
  "pessoas",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    igrejaId: uuid("igreja_id")
      .notNull()
      .default(sql`(current_setting('app.igreja_id', true))::uuid`)
      .references(() => igrejas.id, { onDelete: "cascade" }),
    nome: text("nome").notNull(),
    usuarioId: text("usuario_id").references(() => user.id, { onDelete: "set null" }),
    // O que a pessoa faz na equipe (lib/dominio/escala.ts: FUNCOES). A própria pessoa ou o líder edita.
    funcoes: text("funcoes").array().notNull().default(sql`'{}'::text[]`),
    ativo: boolean("ativo").notNull().default(true),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("pessoas_igreja_id_uq").on(t.igrejaId, t.id),
    uniqueIndex("pessoas_igreja_nome_uq").on(t.igrejaId, sql`lower(${t.nome})`),
  ],
);

export const cultoItens = pgTable(
  "culto_itens",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    igrejaId: uuid("igreja_id")
      .notNull()
      .default(sql`(current_setting('app.igreja_id', true))::uuid`)
      .references(() => igrejas.id, { onDelete: "cascade" }),
    cultoId: uuid("culto_id").notNull(),
    fonte: fonteItemCulto("fonte").notNull(),
    posicao: integer("posicao").notNull(),
    // Nulo quando o título registrado não corresponde a uma única música do repertório.
    musicaId: uuid("musica_id"),
    // Como estava escrito no culto. Preserva o histórico mesmo se a música for renomeada.
    tituloRegistrado: text("titulo_registrado").notNull(),
    // Tom combinado para este culto (pode diferir do tom original da música).
    tom: text("tom"),
    // Quem canta: texto como foi escrito (histórico importado) e, quando escolhido da lista,
    // a pessoa cadastrada (SPEC-0002). O texto acompanha o nome da pessoa ao escolher.
    cantor: text("cantor"),
    pessoaId: uuid("pessoa_id"),
    observacao: text("observacao"),
    // Tom em que a música foi de fato tocada (gravado ao encerrar o culto). "tom" é o planejado.
    tomExecutado: text("tom_executado"),
    // Rastreabilidade (RNF-08): quem mexeu por último no tom/cantor e quando.
    alteradoEm: timestamp("alterado_em", { withTimezone: true }),
    alteradoPor: text("alterado_por").references(() => user.id, { onDelete: "set null" }),
  },
  (t) => [
    foreignKey({
      name: "culto_itens_culto_fk",
      columns: [t.igrejaId, t.cultoId],
      foreignColumns: [cultos.igrejaId, cultos.id],
    }).onDelete("cascade"),
    // Sem cascade: apagar uma música usada em culto é bloqueado (histórico não se perde).
    foreignKey({
      name: "culto_itens_musica_fk",
      columns: [t.igrejaId, t.musicaId],
      foreignColumns: [musicas.igrejaId, musicas.id],
    }),
    foreignKey({
      name: "culto_itens_pessoa_fk",
      columns: [t.igrejaId, t.pessoaId],
      foreignColumns: [pessoas.igrejaId, pessoas.id],
    }),
    uniqueIndex("culto_itens_posicao_uq").on(t.cultoId, t.fonte, t.posicao),
    index("culto_itens_pessoa_idx").on(t.pessoaId),
    index("culto_itens_musica_idx").on(t.musicaId),
  ],
);

// Tom habitual de uma pessoa para uma música (SPEC-0002). Muda só por ação explícita:
// cantar uma vez em outro tom não altera este registro. O histórico real vem dos cultos.
export const tonsPreferidos = pgTable(
  "tons_preferidos",
  {
    igrejaId: uuid("igreja_id")
      .notNull()
      .default(sql`(current_setting('app.igreja_id', true))::uuid`)
      .references(() => igrejas.id, { onDelete: "cascade" }),
    pessoaId: uuid("pessoa_id").notNull(),
    musicaId: uuid("musica_id").notNull(),
    tom: text("tom").notNull(),
    tomAnterior: text("tom_anterior"),
    atualizadoEm: timestamp("atualizado_em", { withTimezone: true }).notNull().defaultNow(),
    atualizadoPor: text("atualizado_por").references(() => user.id, { onDelete: "set null" }),
  },
  (t) => [
    primaryKey({ columns: [t.igrejaId, t.pessoaId, t.musicaId] }),
    foreignKey({ name: "tons_preferidos_pessoa_fk", columns: [t.igrejaId, t.pessoaId], foreignColumns: [pessoas.igrejaId, pessoas.id] }).onDelete("cascade"),
    foreignKey({ name: "tons_preferidos_musica_fk", columns: [t.igrejaId, t.musicaId], foreignColumns: [musicas.igrejaId, musicas.id] }).onDelete("cascade"),
  ],
);

// Escala: quem serve em qual função em cada culto. A pessoa escalada confirma ou avisa que não pode.
export const statusEscala = pgEnum("status_escala", ["pendente", "confirmado", "recusado"]);

export const escalas = pgTable(
  "escalas",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    igrejaId: uuid("igreja_id")
      .notNull()
      .default(sql`(current_setting('app.igreja_id', true))::uuid`)
      .references(() => igrejas.id, { onDelete: "cascade" }),
    cultoId: uuid("culto_id").notNull(),
    pessoaId: uuid("pessoa_id").notNull(),
    funcao: text("funcao").notNull(),
    status: statusEscala("status").notNull().default("pendente"),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
    criadoPor: text("criado_por").references(() => user.id, { onDelete: "set null" }),
    respondidoEm: timestamp("respondido_em", { withTimezone: true }),
  },
  (t) => [
    foreignKey({ name: "escalas_culto_fk", columns: [t.igrejaId, t.cultoId], foreignColumns: [cultos.igrejaId, cultos.id] }).onDelete("cascade"),
    foreignKey({ name: "escalas_pessoa_fk", columns: [t.igrejaId, t.pessoaId], foreignColumns: [pessoas.igrejaId, pessoas.id] }).onDelete("cascade"),
    uniqueIndex("escalas_culto_pessoa_funcao_uq").on(t.cultoId, t.pessoaId, t.funcao),
    index("escalas_pessoa_idx").on(t.pessoaId),
  ],
);

// Dias em que a pessoa não pode servir (RF-41): um dia ou um período, com motivo opcional.
export const indisponibilidades = pgTable(
  "indisponibilidades",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    igrejaId: uuid("igreja_id")
      .notNull()
      .default(sql`(current_setting('app.igreja_id', true))::uuid`)
      .references(() => igrejas.id, { onDelete: "cascade" }),
    pessoaId: uuid("pessoa_id").notNull(),
    inicio: date("inicio").notNull(),
    fim: date("fim").notNull(),
    motivo: text("motivo"),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
    criadoPor: text("criado_por").references(() => user.id, { onDelete: "set null" }),
  },
  (t) => [
    foreignKey({ name: "indisponibilidades_pessoa_fk", columns: [t.igrejaId, t.pessoaId], foreignColumns: [pessoas.igrejaId, pessoas.id] }).onDelete("cascade"),
    index("indisponibilidades_igreja_periodo_idx").on(t.igrejaId, t.inicio, t.fim),
    check("indisponibilidades_periodo_ck", sql`${t.fim} >= ${t.inicio}`),
  ],
);

// Convite para entrar na equipe (RF-63). O link leva um código aleatório; no banco fica
// só o hash. Vale uma vez e expira. Aceitar é feito pela função aceitar_convite (0011).
export const convites = pgTable(
  "convites",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    igrejaId: uuid("igreja_id")
      .notNull()
      .default(sql`(current_setting('app.igreja_id', true))::uuid`)
      .references(() => igrejas.id, { onDelete: "cascade" }),
    codigoHash: text("codigo_hash").notNull().unique(),
    papel: papel("papel").notNull(),
    pessoaId: uuid("pessoa_id"),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
    criadoPor: text("criado_por").references(() => user.id, { onDelete: "set null" }),
    expiraEm: timestamp("expira_em", { withTimezone: true }).notNull(),
    usadoPor: text("usado_por").references(() => user.id, { onDelete: "set null" }),
    usadoEm: timestamp("usado_em", { withTimezone: true }),
  },
  (t) => [
    foreignKey({ name: "convites_pessoa_fk", columns: [t.igrejaId, t.pessoaId], foreignColumns: [pessoas.igrejaId, pessoas.id] }).onDelete("cascade"),
    index("convites_igreja_idx").on(t.igrejaId),
  ],
);

// Aparelhos que recebem avisos (Web Push). É da conta, não de uma igreja: o mesmo celular serve
// a todas as igrejas da pessoa. Gravação só pela função registrar_aparelho (0015).
export const aparelhos = pgTable(
  "aparelhos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    usuarioId: text("usuario_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    // Endereço de entrega dado pelo navegador (Google, Apple, Mozilla ou Microsoft).
    endpoint: text("endpoint").notNull().unique(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("aparelhos_usuario_idx").on(t.usuarioId)],
);

// Lembretes já enviados: um por pessoa, tipo e etapa (dias antes do culto).
export const lembretes = pgTable(
  "lembretes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    igrejaId: uuid("igreja_id")
      .notNull()
      .default(sql`(current_setting('app.igreja_id', true))::uuid`)
      .references(() => igrejas.id, { onDelete: "cascade" }),
    cultoId: uuid("culto_id").notNull(),
    pessoaId: uuid("pessoa_id").notNull(),
    // "musicas": o líder precisa escolher as músicas; "escala": a pessoa serve neste culto.
    tipo: text("tipo").$type<"musicas" | "escala">().notNull(),
    etapa: integer("etapa").notNull(),
    enviadoEm: timestamp("enviado_em", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    foreignKey({ name: "lembretes_culto_fk", columns: [t.igrejaId, t.cultoId], foreignColumns: [cultos.igrejaId, cultos.id] }).onDelete("cascade"),
    foreignKey({ name: "lembretes_pessoa_fk", columns: [t.igrejaId, t.pessoaId], foreignColumns: [pessoas.igrejaId, pessoas.id] }).onDelete("cascade"),
    uniqueIndex("lembretes_culto_pessoa_tipo_etapa_uq").on(t.cultoId, t.pessoaId, t.tipo, t.etapa),
    check("lembretes_tipo_ck", sql`${t.tipo} in ('musicas', 'escala')`),
  ],
);

export type Papel = (typeof papel.enumValues)[number];
export type Escala = typeof escalas.$inferSelect;
export type Convite = typeof convites.$inferSelect;
export type Indisponibilidade = typeof indisponibilidades.$inferSelect;
export type Pessoa = typeof pessoas.$inferSelect;
export type Musica = typeof musicas.$inferSelect;
export type MusicaParte = typeof musicaPartes.$inferSelect;
export type Culto = typeof cultos.$inferSelect;
export type CultoItem = typeof cultoItens.$inferSelect;
