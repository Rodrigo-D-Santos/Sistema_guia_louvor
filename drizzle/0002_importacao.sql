CREATE TYPE "public"."fonte_item_culto" AS ENUM('setlist', 'cifra');--> statement-breakpoint
CREATE TABLE "culto_itens" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"igreja_id" uuid DEFAULT (current_setting('app.igreja_id', true))::uuid NOT NULL,
	"culto_id" uuid NOT NULL,
	"fonte" "fonte_item_culto" NOT NULL,
	"posicao" integer NOT NULL,
	"musica_id" uuid,
	"titulo_registrado" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cultos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"igreja_id" uuid DEFAULT (current_setting('app.igreja_id', true))::uuid NOT NULL,
	"data" date NOT NULL,
	"nome" text NOT NULL,
	"ocasiao" text,
	"observacoes" text,
	"link_documento" text,
	"chave_importacao" text,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "musica_partes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"igreja_id" uuid DEFAULT (current_setting('app.igreja_id', true))::uuid NOT NULL,
	"musica_id" uuid NOT NULL,
	"ordem" integer NOT NULL,
	"titulo" text NOT NULL,
	"conteudo" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "musicas" ADD COLUMN "compasso" text;--> statement-breakpoint
ALTER TABLE "musicas" ADD COLUMN "observacoes" text;--> statement-breakpoint
ALTER TABLE "musicas" ADD COLUMN "chave_importacao" text;--> statement-breakpoint
-- Índices únicos (igreja_id, id) antes das chaves estrangeiras compostas que dependem deles.
CREATE UNIQUE INDEX "cultos_igreja_id_uq" ON "cultos" USING btree ("igreja_id","id");--> statement-breakpoint
CREATE UNIQUE INDEX "musicas_igreja_id_uq" ON "musicas" USING btree ("igreja_id","id");--> statement-breakpoint
ALTER TABLE "culto_itens" ADD CONSTRAINT "culto_itens_igreja_id_igrejas_id_fk" FOREIGN KEY ("igreja_id") REFERENCES "public"."igrejas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "culto_itens" ADD CONSTRAINT "culto_itens_culto_fk" FOREIGN KEY ("igreja_id","culto_id") REFERENCES "public"."cultos"("igreja_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "culto_itens" ADD CONSTRAINT "culto_itens_musica_fk" FOREIGN KEY ("igreja_id","musica_id") REFERENCES "public"."musicas"("igreja_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cultos" ADD CONSTRAINT "cultos_igreja_id_igrejas_id_fk" FOREIGN KEY ("igreja_id") REFERENCES "public"."igrejas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "musica_partes" ADD CONSTRAINT "musica_partes_igreja_id_igrejas_id_fk" FOREIGN KEY ("igreja_id") REFERENCES "public"."igrejas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "musica_partes" ADD CONSTRAINT "musica_partes_musica_fk" FOREIGN KEY ("igreja_id","musica_id") REFERENCES "public"."musicas"("igreja_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "culto_itens_posicao_uq" ON "culto_itens" USING btree ("culto_id","fonte","posicao");--> statement-breakpoint
CREATE INDEX "culto_itens_musica_idx" ON "culto_itens" USING btree ("musica_id");--> statement-breakpoint
CREATE INDEX "cultos_igreja_data_idx" ON "cultos" USING btree ("igreja_id","data");--> statement-breakpoint
CREATE UNIQUE INDEX "cultos_importacao_uq" ON "cultos" USING btree ("igreja_id","chave_importacao");--> statement-breakpoint
CREATE UNIQUE INDEX "musica_partes_ordem_uq" ON "musica_partes" USING btree ("musica_id","ordem");--> statement-breakpoint
CREATE UNIQUE INDEX "musicas_importacao_uq" ON "musicas" USING btree ("igreja_id","chave_importacao");
