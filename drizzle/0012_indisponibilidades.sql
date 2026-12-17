CREATE TABLE "indisponibilidades" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"igreja_id" uuid DEFAULT (current_setting('app.igreja_id', true))::uuid NOT NULL,
	"pessoa_id" uuid NOT NULL,
	"inicio" date NOT NULL,
	"fim" date NOT NULL,
	"motivo" text,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"criado_por" text,
	CONSTRAINT "indisponibilidades_periodo_ck" CHECK ("indisponibilidades"."fim" >= "indisponibilidades"."inicio")
);
--> statement-breakpoint
ALTER TABLE "indisponibilidades" ADD CONSTRAINT "indisponibilidades_igreja_id_igrejas_id_fk" FOREIGN KEY ("igreja_id") REFERENCES "public"."igrejas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "indisponibilidades" ADD CONSTRAINT "indisponibilidades_criado_por_user_id_fk" FOREIGN KEY ("criado_por") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "indisponibilidades" ADD CONSTRAINT "indisponibilidades_pessoa_fk" FOREIGN KEY ("igreja_id","pessoa_id") REFERENCES "public"."pessoas"("igreja_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "indisponibilidades_igreja_periodo_idx" ON "indisponibilidades" USING btree ("igreja_id","inicio","fim");
--> statement-breakpoint
-- Isolamento por igreja (mesmo modelo de 0010_escalas.sql, ADR-0004).
GRANT SELECT, INSERT, UPDATE, DELETE ON "indisponibilidades" TO tomguia_app;
--> statement-breakpoint
ALTER TABLE "indisponibilidades" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY indisponibilidades_igreja ON "indisponibilidades" FOR ALL TO tomguia_app
  USING (igreja_id = app_igreja_id() AND igreja_id IN (SELECT app_igrejas_do_usuario()))
  WITH CHECK (igreja_id = app_igreja_id() AND igreja_id IN (SELECT app_igrejas_do_usuario()));
