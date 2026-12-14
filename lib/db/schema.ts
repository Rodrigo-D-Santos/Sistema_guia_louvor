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
  index,
  integer,
  pgEnum,
  pgTable,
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
    criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
    criadoPor: text("criado_por").references(() => user.id, { onDelete: "set null" }),
  },
  (t) => [index("musicas_igreja_titulo_idx").on(t.igrejaId, t.titulo)],
);

export type Papel = (typeof papel.enumValues)[number];
export type Musica = typeof musicas.$inferSelect;
