CREATE TABLE "pessoas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"igreja_id" uuid DEFAULT (current_setting('app.igreja_id', true))::uuid NOT NULL,
	"nome" text NOT NULL,
	"usuario_id" text,
	"ativo" boolean DEFAULT true NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tons_preferidos" (
	"igreja_id" uuid DEFAULT (current_setting('app.igreja_id', true))::uuid NOT NULL,
	"pessoa_id" uuid NOT NULL,
	"musica_id" uuid NOT NULL,
	"tom" text NOT NULL,
	"tom_anterior" text,
	"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"atualizado_por" text,
	CONSTRAINT "tons_preferidos_igreja_id_pessoa_id_musica_id_pk" PRIMARY KEY("igreja_id","pessoa_id","musica_id")
);
--> statement-breakpoint
CREATE UNIQUE INDEX "pessoas_igreja_id_uq" ON "pessoas" USING btree ("igreja_id","id");
--> statement-breakpoint
CREATE UNIQUE INDEX "pessoas_igreja_nome_uq" ON "pessoas" USING btree ("igreja_id",lower("nome"));
--> statement-breakpoint
ALTER TABLE "culto_itens" ADD COLUMN "pessoa_id" uuid;
--> statement-breakpoint
ALTER TABLE "pessoas" ADD CONSTRAINT "pessoas_igreja_id_igrejas_id_fk" FOREIGN KEY ("igreja_id") REFERENCES "public"."igrejas"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "pessoas" ADD CONSTRAINT "pessoas_usuario_id_user_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "tons_preferidos" ADD CONSTRAINT "tons_preferidos_igreja_id_igrejas_id_fk" FOREIGN KEY ("igreja_id") REFERENCES "public"."igrejas"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "tons_preferidos" ADD CONSTRAINT "tons_preferidos_atualizado_por_user_id_fk" FOREIGN KEY ("atualizado_por") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "tons_preferidos" ADD CONSTRAINT "tons_preferidos_pessoa_fk" FOREIGN KEY ("igreja_id","pessoa_id") REFERENCES "public"."pessoas"("igreja_id","id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "tons_preferidos" ADD CONSTRAINT "tons_preferidos_musica_fk" FOREIGN KEY ("igreja_id","musica_id") REFERENCES "public"."musicas"("igreja_id","id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "culto_itens" ADD CONSTRAINT "culto_itens_pessoa_fk" FOREIGN KEY ("igreja_id","pessoa_id") REFERENCES "public"."pessoas"("igreja_id","id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "culto_itens_pessoa_idx" ON "culto_itens" USING btree ("pessoa_id");
--> statement-breakpoint
-- Isolamento por igreja (mesmo modelo de 0003_rls_importacao.sql, ADR-0004).
GRANT SELECT, INSERT, UPDATE, DELETE ON "pessoas", "tons_preferidos" TO tomguia_app;
--> statement-breakpoint
ALTER TABLE "pessoas" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY pessoas_igreja ON "pessoas" FOR ALL TO tomguia_app
  USING (igreja_id = app_igreja_id() AND igreja_id IN (SELECT app_igrejas_do_usuario()))
  WITH CHECK (igreja_id = app_igreja_id() AND igreja_id IN (SELECT app_igrejas_do_usuario()));
--> statement-breakpoint
ALTER TABLE "tons_preferidos" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY tons_preferidos_igreja ON "tons_preferidos" FOR ALL TO tomguia_app
  USING (igreja_id = app_igreja_id() AND igreja_id IN (SELECT app_igrejas_do_usuario()))
  WITH CHECK (igreja_id = app_igreja_id() AND igreja_id IN (SELECT app_igrejas_do_usuario()));
