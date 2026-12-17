ALTER TABLE "culto_itens" ADD COLUMN "tom_executado" text;--> statement-breakpoint
ALTER TABLE "culto_itens" ADD COLUMN "alterado_em" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "culto_itens" ADD COLUMN "alterado_por" text;--> statement-breakpoint
ALTER TABLE "cultos" ADD COLUMN "responsavel_id" uuid;--> statement-breakpoint
ALTER TABLE "cultos" ADD COLUMN "encerrado_em" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "cultos" ADD COLUMN "encerrado_por" text;--> statement-breakpoint
ALTER TABLE "musicas" ADD COLUMN "temas" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "musicas" ADD COLUMN "mapa" text;--> statement-breakpoint
ALTER TABLE "musicas" ADD COLUMN "notas_vs" text;--> statement-breakpoint
ALTER TABLE "culto_itens" ADD CONSTRAINT "culto_itens_alterado_por_user_id_fk" FOREIGN KEY ("alterado_por") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cultos" ADD CONSTRAINT "cultos_encerrado_por_user_id_fk" FOREIGN KEY ("encerrado_por") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cultos" ADD CONSTRAINT "cultos_responsavel_fk" FOREIGN KEY ("igreja_id","responsavel_id") REFERENCES "public"."pessoas"("igreja_id","id") ON DELETE no action ON UPDATE no action;