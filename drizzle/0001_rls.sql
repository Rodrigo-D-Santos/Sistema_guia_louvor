-- Isolamento entre igrejas no próprio banco (ADR-0004): segunda barreira,
-- além do filtro por igreja_id que o código sempre aplica.
--
-- Como funciona:
-- * A aplicação conecta com o papel "tomguia_app", que NÃO é dono das tabelas
--   e NÃO tem BYPASSRLS. Migrações rodam com o dono (postgres).
-- * Em cada transação, a aplicação informa quem é o usuário e qual a igreja:
--     set_config('app.usuario_id', ..., true) e set_config('app.igreja_id', ..., true)
-- * As políticas abaixo só mostram/aceitam linhas da igreja informada E das
--   igrejas de que o usuário é membro. Se o código errar o filtro, o banco barra.
--
-- A senha do tomguia_app NÃO fica aqui: é definida uma vez à mão
-- (docs/15-configuracao-e-deploy.md).

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'tomguia_app') THEN
    CREATE ROLE tomguia_app NOLOGIN NOBYPASSRLS;
  END IF;
END
$$;
--> statement-breakpoint
GRANT USAGE ON SCHEMA public TO tomguia_app;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON "user", "session", "account", "verification", "igrejas", "membros", "musicas" TO tomguia_app;
--> statement-breakpoint
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO tomguia_app;
--> statement-breakpoint

-- Funções auxiliares. SECURITY DEFINER: rodam com o dono, para consultar
-- "membros" sem cair na própria política (evita recursão).
CREATE OR REPLACE FUNCTION app_usuario_id() RETURNS text
  LANGUAGE sql STABLE
  AS $$ SELECT nullif(current_setting('app.usuario_id', true), '') $$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION app_igreja_id() RETURNS uuid
  LANGUAGE sql STABLE
  AS $$ SELECT nullif(current_setting('app.igreja_id', true), '')::uuid $$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION app_igrejas_do_usuario() RETURNS SETOF uuid
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
  AS $$ SELECT igreja_id FROM membros WHERE usuario_id = app_usuario_id() $$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION app_igrejas_do_usuario() FROM PUBLIC;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION app_usuario_id(), app_igreja_id(), app_igrejas_do_usuario() TO tomguia_app;
--> statement-breakpoint

-- igrejas: o usuário enxerga só as igrejas de que é membro. Criar/alterar
-- igrejas é operação administrativa (scripts com o dono), não da aplicação.
ALTER TABLE "igrejas" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY igrejas_leitura ON "igrejas" FOR SELECT TO tomguia_app
  USING (id IN (SELECT app_igrejas_do_usuario()));
--> statement-breakpoint

-- membros: vejo meus vínculos e os membros da igreja do contexto.
-- Alterações só dentro da igreja do contexto (o código exige papel "administrar").
ALTER TABLE "membros" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY membros_leitura ON "membros" FOR SELECT TO tomguia_app
  USING (
    usuario_id = app_usuario_id()
    OR (igreja_id = app_igreja_id() AND igreja_id IN (SELECT app_igrejas_do_usuario()))
  );
--> statement-breakpoint
CREATE POLICY membros_escrita ON "membros" FOR ALL TO tomguia_app
  USING (igreja_id = app_igreja_id() AND igreja_id IN (SELECT app_igrejas_do_usuario()))
  WITH CHECK (igreja_id = app_igreja_id() AND igreja_id IN (SELECT app_igrejas_do_usuario()));
--> statement-breakpoint

-- musicas (modelo para toda tabela de domínio futura): só a igreja do
-- contexto, e só se o usuário for membro dela.
ALTER TABLE "musicas" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY musicas_igreja ON "musicas" FOR ALL TO tomguia_app
  USING (igreja_id = app_igreja_id() AND igreja_id IN (SELECT app_igrejas_do_usuario()))
  WITH CHECK (igreja_id = app_igreja_id() AND igreja_id IN (SELECT app_igrejas_do_usuario()));
--> statement-breakpoint

-- Tabelas de login (Better Auth): só a aplicação acessa. RLS ligado com política
-- liberada apenas para tomguia_app, para que nenhum outro papel do banco (por
-- exemplo os papéis "anon"/"authenticated" da API automática do Supabase)
-- consiga ler sessões ou contas.
ALTER TABLE "user" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "session" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "account" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "verification" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY user_app ON "user" FOR ALL TO tomguia_app USING (true) WITH CHECK (true);
--> statement-breakpoint
CREATE POLICY session_app ON "session" FOR ALL TO tomguia_app USING (true) WITH CHECK (true);
--> statement-breakpoint
CREATE POLICY account_app ON "account" FOR ALL TO tomguia_app USING (true) WITH CHECK (true);
--> statement-breakpoint
CREATE POLICY verification_app ON "verification" FOR ALL TO tomguia_app USING (true) WITH CHECK (true);
