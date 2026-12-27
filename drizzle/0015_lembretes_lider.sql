CREATE TABLE "aparelhos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"usuario_id" text NOT NULL,
	"endpoint" text NOT NULL,
	"p256dh" text NOT NULL,
	"auth" text NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "aparelhos_endpoint_unique" UNIQUE("endpoint")
);
--> statement-breakpoint
CREATE TABLE "lembretes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"igreja_id" uuid DEFAULT (current_setting('app.igreja_id', true))::uuid NOT NULL,
	"culto_id" uuid NOT NULL,
	"pessoa_id" uuid NOT NULL,
	"tipo" text NOT NULL,
	"etapa" integer NOT NULL,
	"enviado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "lembretes_tipo_ck" CHECK ("lembretes"."tipo" in ('musicas', 'escala'))
);
--> statement-breakpoint
ALTER TABLE "aparelhos" ADD CONSTRAINT "aparelhos_usuario_id_user_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lembretes" ADD CONSTRAINT "lembretes_igreja_id_igrejas_id_fk" FOREIGN KEY ("igreja_id") REFERENCES "public"."igrejas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lembretes" ADD CONSTRAINT "lembretes_culto_fk" FOREIGN KEY ("igreja_id","culto_id") REFERENCES "public"."cultos"("igreja_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lembretes" ADD CONSTRAINT "lembretes_pessoa_fk" FOREIGN KEY ("igreja_id","pessoa_id") REFERENCES "public"."pessoas"("igreja_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "aparelhos_usuario_idx" ON "aparelhos" USING btree ("usuario_id");--> statement-breakpoint
CREATE UNIQUE INDEX "lembretes_culto_pessoa_tipo_etapa_uq" ON "lembretes" USING btree ("culto_id","pessoa_id","tipo","etapa");
--> statement-breakpoint
-- Lembretes: isolamento por igreja (mesmo modelo de 0010_escalas.sql, ADR-0004).
GRANT SELECT, INSERT, UPDATE, DELETE ON "lembretes" TO tomguia_app;
--> statement-breakpoint
ALTER TABLE "lembretes" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY lembretes_igreja ON "lembretes" FOR ALL TO tomguia_app
  USING (igreja_id = app_igreja_id() AND igreja_id IN (SELECT app_igrejas_do_usuario()))
  WITH CHECK (igreja_id = app_igreja_id() AND igreja_id IN (SELECT app_igrejas_do_usuario()));
--> statement-breakpoint
-- Aparelhos: cada conta lê e apaga só os seus. Gravar, só por registrar_aparelho.
REVOKE INSERT, UPDATE ON "aparelhos" FROM tomguia_app;
--> statement-breakpoint
GRANT SELECT, DELETE ON "aparelhos" TO tomguia_app;
--> statement-breakpoint
ALTER TABLE "aparelhos" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY aparelhos_dono ON "aparelhos" FOR ALL TO tomguia_app
  USING (usuario_id = app_usuario_id())
  WITH CHECK (usuario_id = app_usuario_id());
--> statement-breakpoint
-- Liga o aparelho à conta da transação. Se outra conta usava o mesmo navegador, o aparelho
-- passa para a atual: ninguém recebe aviso de outra pessoa num celular emprestado.
CREATE OR REPLACE FUNCTION registrar_aparelho(p_endpoint text, p_p256dh text, p_auth text) RETURNS void
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public
  AS $$
  BEGIN
    IF app_usuario_id() IS NULL THEN
      RAISE EXCEPTION 'sem usuario na transacao';
    END IF;
    INSERT INTO aparelhos (usuario_id, endpoint, p256dh, auth)
      VALUES (app_usuario_id(), p_endpoint, p_p256dh, p_auth)
      ON CONFLICT (endpoint) DO UPDATE
        SET usuario_id = excluded.usuario_id, p256dh = excluded.p256dh, auth = excluded.auth;
  END
  $$;
--> statement-breakpoint
-- A tarefa diária não tem usuário logado, então não passa pela RLS. Esta função devolve só o
-- necessário: líderes com aparelho ligado e culto próximo ainda sem repertório. O resto do
-- trabalho é feito no contexto de cada líder. A regra de quem lidera é a mesma de
-- lideresDoCulto (lib/dominio/lembrete.ts).
CREATE OR REPLACE FUNCTION lembretes_candidatos(p_desde date, p_ate date, p_minimo int)
  RETURNS TABLE (
    igreja_id uuid, igreja_slug text, igreja_nome text, usuario_id text, papel papel,
    pessoa_id uuid, culto_id uuid, culto_nome text, culto_data date, musicas int
  )
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
  AS $$
    WITH proximos AS (
      SELECT c.*, (
        SELECT greatest(count(*) FILTER (WHERE i.fonte = 'setlist'), count(*) FILTER (WHERE i.fonte = 'cifra'))::int
          FROM culto_itens i WHERE i.igreja_id = c.igreja_id AND i.culto_id = c.id
      ) AS total
        FROM cultos c
       WHERE c.data BETWEEN p_desde AND p_ate AND c.arquivado_em IS NULL AND c.encerrado_em IS NULL
    ), lideres AS (
      SELECT c.id AS culto, e.pessoa_id AS pessoa
        FROM proximos c JOIN escalas e ON e.igreja_id = c.igreja_id AND e.culto_id = c.id
       WHERE e.funcao = 'Ministro' AND e.status <> 'recusado'
      UNION
      SELECT c.id, c.responsavel_id
        FROM proximos c
       WHERE c.responsavel_id IS NOT NULL
         AND NOT EXISTS (
           SELECT 1 FROM escalas e
            WHERE e.igreja_id = c.igreja_id AND e.culto_id = c.id AND e.funcao = 'Ministro'
              AND (e.status <> 'recusado' OR e.pessoa_id = c.responsavel_id))
    )
    SELECT c.igreja_id, g.slug, g.nome, p.usuario_id, m.papel, p.id, c.id, c.nome, c.data, c.total
      FROM lideres l
      JOIN proximos c ON c.id = l.culto
      JOIN igrejas g ON g.id = c.igreja_id
      JOIN pessoas p ON p.igreja_id = c.igreja_id AND p.id = l.pessoa AND p.ativo
      JOIN membros m ON m.igreja_id = c.igreja_id AND m.usuario_id = p.usuario_id
     WHERE c.total < p_minimo
       AND EXISTS (SELECT 1 FROM aparelhos a WHERE a.usuario_id = p.usuario_id)
     ORDER BY c.data, p.id
  $$;
--> statement-breakpoint
-- Quem está escalado num culto próximo (e não recusou), com aparelho ligado. Uma linha por pessoa e
-- culto, mesmo com mais de uma função.
CREATE OR REPLACE FUNCTION escalados_candidatos(p_desde date, p_ate date)
  RETURNS TABLE (
    igreja_id uuid, igreja_slug text, igreja_nome text, usuario_id text, papel papel,
    pessoa_id uuid, culto_id uuid, culto_nome text, culto_data date, musicas int,
    funcoes text[], a_confirmar boolean
  )
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
  AS $$
    SELECT c.igreja_id, g.slug, g.nome, p.usuario_id, m.papel, p.id, c.id, c.nome, c.data,
           (SELECT greatest(count(*) FILTER (WHERE i.fonte = 'setlist'), count(*) FILTER (WHERE i.fonte = 'cifra'))::int
              FROM culto_itens i WHERE i.igreja_id = c.igreja_id AND i.culto_id = c.id),
           array_agg(e.funcao), bool_or(e.status = 'pendente')
      FROM cultos c
      JOIN escalas e ON e.igreja_id = c.igreja_id AND e.culto_id = c.id AND e.status <> 'recusado'
      JOIN igrejas g ON g.id = c.igreja_id
      JOIN pessoas p ON p.igreja_id = c.igreja_id AND p.id = e.pessoa_id AND p.ativo
      JOIN membros m ON m.igreja_id = c.igreja_id AND m.usuario_id = p.usuario_id
     WHERE c.data BETWEEN p_desde AND p_ate AND c.arquivado_em IS NULL AND c.encerrado_em IS NULL
       AND EXISTS (SELECT 1 FROM aparelhos a WHERE a.usuario_id = p.usuario_id)
     GROUP BY c.igreja_id, g.slug, g.nome, p.usuario_id, m.papel, p.id, c.id, c.nome, c.data
     ORDER BY c.data, p.id
  $$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION registrar_aparelho(text, text, text), lembretes_candidatos(date, date, int), escalados_candidatos(date, date) FROM PUBLIC;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION registrar_aparelho(text, text, text), lembretes_candidatos(date, date, int), escalados_candidatos(date, date) TO tomguia_app;
