-- Isolamento por igreja para as tabelas de partes, cultos e itens de culto
-- (mesmo modelo de "musicas" em 0001_rls.sql, ADR-0004).
GRANT SELECT, INSERT, UPDATE, DELETE ON "musica_partes", "cultos", "culto_itens" TO tomguia_app;
--> statement-breakpoint
ALTER TABLE "musica_partes" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY musica_partes_igreja ON "musica_partes" FOR ALL TO tomguia_app
  USING (igreja_id = app_igreja_id() AND igreja_id IN (SELECT app_igrejas_do_usuario()))
  WITH CHECK (igreja_id = app_igreja_id() AND igreja_id IN (SELECT app_igrejas_do_usuario()));
--> statement-breakpoint
ALTER TABLE "cultos" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY cultos_igreja ON "cultos" FOR ALL TO tomguia_app
  USING (igreja_id = app_igreja_id() AND igreja_id IN (SELECT app_igrejas_do_usuario()))
  WITH CHECK (igreja_id = app_igreja_id() AND igreja_id IN (SELECT app_igrejas_do_usuario()));
--> statement-breakpoint
ALTER TABLE "culto_itens" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY culto_itens_igreja ON "culto_itens" FOR ALL TO tomguia_app
  USING (igreja_id = app_igreja_id() AND igreja_id IN (SELECT app_igrejas_do_usuario()))
  WITH CHECK (igreja_id = app_igreja_id() AND igreja_id IN (SELECT app_igrejas_do_usuario()));
