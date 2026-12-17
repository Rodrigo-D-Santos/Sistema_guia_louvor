CREATE TABLE "convites" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"igreja_id" uuid DEFAULT (current_setting('app.igreja_id', true))::uuid NOT NULL,
	"codigo_hash" text NOT NULL,
	"papel" "papel" NOT NULL,
	"pessoa_id" uuid,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"criado_por" text,
	"expira_em" timestamp with time zone NOT NULL,
	"usado_por" text,
	"usado_em" timestamp with time zone,
	CONSTRAINT "convites_codigo_hash_unique" UNIQUE("codigo_hash")
);
--> statement-breakpoint
ALTER TABLE "convites" ADD CONSTRAINT "convites_igreja_id_igrejas_id_fk" FOREIGN KEY ("igreja_id") REFERENCES "public"."igrejas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "convites" ADD CONSTRAINT "convites_criado_por_user_id_fk" FOREIGN KEY ("criado_por") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "convites" ADD CONSTRAINT "convites_usado_por_user_id_fk" FOREIGN KEY ("usado_por") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "convites" ADD CONSTRAINT "convites_pessoa_fk" FOREIGN KEY ("igreja_id","pessoa_id") REFERENCES "public"."pessoas"("igreja_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "convites_igreja_idx" ON "convites" USING btree ("igreja_id");--> statement-breakpoint
-- Isolamento por igreja (mesmo modelo de 0010_escalas.sql, ADR-0004).
GRANT SELECT, INSERT, UPDATE, DELETE ON "convites" TO tomguia_app;
--> statement-breakpoint
ALTER TABLE "convites" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY convites_igreja ON "convites" FOR ALL TO tomguia_app
  USING (igreja_id = app_igreja_id() AND igreja_id IN (SELECT app_igrejas_do_usuario()))
  WITH CHECK (igreja_id = app_igreja_id() AND igreja_id IN (SELECT app_igrejas_do_usuario()));
--> statement-breakpoint
-- Quem abre o link ainda não é membro (nem tem conta): estas duas funções rodam com o
-- dono e expõem só o necessário de UM convite válido, achado pelo hash do código.
CREATE OR REPLACE FUNCTION convite_valido(p_hash text)
  RETURNS TABLE (igreja_nome text, igreja_slug text, papel papel, pessoa_nome text)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
  AS $$
    SELECT i.nome, i.slug, c.papel, p.nome
      FROM convites c
      JOIN igrejas i ON i.id = c.igreja_id
      LEFT JOIN pessoas p ON p.igreja_id = c.igreja_id AND p.id = c.pessoa_id
     WHERE c.codigo_hash = p_hash AND c.usado_em IS NULL AND c.expira_em > now()
  $$;
--> statement-breakpoint
-- Aceita o convite para o usuário da transação (app.usuario_id): vira membro com o papel
-- do convite, fica ligado à pessoa já cadastrada (se houver) e o convite é gasto.
-- Devolve o slug da igreja, ou null se o convite não vale mais.
CREATE OR REPLACE FUNCTION aceitar_convite(p_hash text) RETURNS text
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public
  AS $$
  DECLARE
    v_usuario text := app_usuario_id();
    v_convite convites%ROWTYPE;
    v_slug text;
  BEGIN
    IF v_usuario IS NULL THEN
      RETURN NULL;
    END IF;
    SELECT * INTO v_convite FROM convites
     WHERE codigo_hash = p_hash AND usado_em IS NULL AND expira_em > now()
     FOR UPDATE;
    IF NOT FOUND THEN
      RETURN NULL;
    END IF;
    INSERT INTO membros (igreja_id, usuario_id, papel)
      VALUES (v_convite.igreja_id, v_usuario, v_convite.papel)
      ON CONFLICT (igreja_id, usuario_id) DO NOTHING;
    IF v_convite.pessoa_id IS NOT NULL AND NOT EXISTS (
      SELECT 1 FROM pessoas WHERE igreja_id = v_convite.igreja_id AND usuario_id = v_usuario
    ) THEN
      UPDATE pessoas SET usuario_id = v_usuario
       WHERE igreja_id = v_convite.igreja_id AND id = v_convite.pessoa_id AND usuario_id IS NULL;
    END IF;
    UPDATE convites SET usado_por = v_usuario, usado_em = now() WHERE id = v_convite.id;
    SELECT slug INTO v_slug FROM igrejas WHERE id = v_convite.igreja_id;
    RETURN v_slug;
  END
  $$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION convite_valido(text), aceitar_convite(text) FROM PUBLIC;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION convite_valido(text), aceitar_convite(text) TO tomguia_app;
