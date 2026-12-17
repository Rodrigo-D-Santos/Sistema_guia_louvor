CREATE TYPE "public"."situacao_musica" AS ENUM('nao_tirada', 'em_andamento', 'tirada', 'revisada');--> statement-breakpoint
ALTER TABLE "musicas" ADD COLUMN "situacao" "situacao_musica" DEFAULT 'nao_tirada' NOT NULL;--> statement-breakpoint
ALTER TABLE "musicas" ADD COLUMN "situacao_em" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "musicas" ADD COLUMN "situacao_por" text;--> statement-breakpoint
ALTER TABLE "musicas" ADD CONSTRAINT "musicas_situacao_por_user_id_fk" FOREIGN KEY ("situacao_por") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
-- Ponto de partida: quem já tem graus ou cifra cadastrados conta como tirada.
UPDATE "musicas" m SET "situacao" = 'tirada'
 WHERE coalesce(trim(m."cifra"), '') <> ''
    OR EXISTS (SELECT 1 FROM "musica_partes" p WHERE p."musica_id" = m."id");
