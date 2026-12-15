CREATE TYPE "public"."status_escala" AS ENUM('pendente', 'confirmado', 'recusado');--> statement-breakpoint
CREATE TABLE "escalas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"igreja_id" uuid DEFAULT (current_setting('app.igreja_id', true))::uuid NOT NULL,
	"culto_id" uuid NOT NULL,
	"pessoa_id" uuid NOT NULL,
	"funcao" text NOT NULL,
	"status" "status_escala" DEFAULT 'pendente' NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"criado_por" text,
	"respondido_em" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "pessoas" ADD COLUMN "funcoes" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "escalas" ADD CONSTRAINT "escalas_igreja_id_igrejas_id_fk" FOREIGN KEY ("igreja_id") REFERENCES "public"."igrejas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "escalas" ADD CONSTRAINT "escalas_criado_por_user_id_fk" FOREIGN KEY ("criado_por") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "escalas" ADD CONSTRAINT "escalas_culto_fk" FOREIGN KEY ("igreja_id","culto_id") REFERENCES "public"."cultos"("igreja_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "escalas" ADD CONSTRAINT "escalas_pessoa_fk" FOREIGN KEY ("igreja_id","pessoa_id") REFERENCES "public"."pessoas"("igreja_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "escalas_culto_pessoa_funcao_uq" ON "escalas" USING btree ("culto_id","pessoa_id","funcao");--> statement-breakpoint
CREATE INDEX "escalas_pessoa_idx" ON "escalas" USING btree ("pessoa_id");--> statement-breakpoint
-- Isolamento por igreja (mesmo modelo de 0008_pessoas_e_tons.sql, ADR-0004).
GRANT SELECT, INSERT, UPDATE, DELETE ON "escalas" TO tomguia_app;
--> statement-breakpoint
ALTER TABLE "escalas" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY escalas_igreja ON "escalas" FOR ALL TO tomguia_app
  USING (igreja_id = app_igreja_id() AND igreja_id IN (SELECT app_igrejas_do_usuario()))
  WITH CHECK (igreja_id = app_igreja_id() AND igreja_id IN (SELECT app_igrejas_do_usuario()));
