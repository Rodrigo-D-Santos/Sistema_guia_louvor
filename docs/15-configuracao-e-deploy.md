# TomGuia — configuração, desenvolvimento e publicação

**Atualização:** 2026-12-14 (Entrega 0). Stack da [ADR-0003](decisoes/ADR-0003-stack.md).

## Mapa rápido

```
Navegador ──► Cloudflare Worker "tomguia" (Next.js via vinext)
                 │  Better Auth (login) · regras · filtro por igreja
                 ▼
              Hyperdrive (pool de conexões, cache DESLIGADO)
                 ▼
              PostgreSQL no Supabase  ← usuário tomguia_app (sem BYPASSRLS)
                                       ← migrações com o usuário postgres (dono)
```

Dois usuários de banco, de propósito:

| Usuário | Usado por | Pode |
| --- | --- | --- |
| `postgres` (dono) | `npm run db:migrar`, `npm run db:seed` | Criar tabelas, igrejas. Ignora RLS. **Nunca** vai para o Worker. |
| `tomguia_app` | O site (Worker) e `npm run dev` | Ler e gravar, sempre sob RLS. Criado pela migração `0001_rls.sql`, sem senha. |

## 1. Rodar no seu PC

Requisitos: Node.js 22+, Git e um Postgres (Docker é o caminho mais simples).

```bash
git clone https://github.com/Rodrigo-D-Santos/Sistema_guia_louvor.git
cd Sistema_guia_louvor
npm install
```

Postgres local com Docker (cria os bancos de desenvolvimento e de testes):

```bash
docker run -d --name tomguia-pg -p 5432:5432 -e POSTGRES_PASSWORD=postgres postgres:16
docker exec tomguia-pg psql -U postgres -c "create database tomguia" -c "create database tomguia_teste"
```

Copie `.env.example` para `.env.local` e preencha. Para o Docker acima:

```
DATABASE_URL_ADMIN=postgres://postgres:postgres@localhost:5432/tomguia
DATABASE_URL_APP=postgres://tomguia_app:app-local@localhost:5432/tomguia
BETTER_AUTH_SECRET=<gere com: openssl rand -base64 32>
BETTER_AUTH_URL=http://localhost:5173
EMAIL_MODO=console
SEED_ADMIN_EMAIL=<seu e-mail>
SEED_ADMIN_NOME=Rodrigo
TEST_DATABASE_URL_ADMIN=postgres://postgres:postgres@localhost:5432/tomguia_teste
TEST_APP_SENHA=app-local
```

Banco, senha do usuário da aplicação e dados iniciais:

```bash
npm run db:migrar
docker exec tomguia-pg psql -U postgres -d tomguia -c "alter role tomguia_app with login password 'app-local'"
npm run db:seed
npm run dev          # http://localhost:5173
```

Para entrar: em `/entrar`, informe o e-mail do seed. Como `EMAIL_MODO=console`, o link de acesso aparece **no terminal** do `npm run dev`; copie e abra no navegador.

Verificações:

```bash
npm test             # regras + isolamento entre igrejas (usa o banco *_teste, que é apagado e recriado)
npm run typecheck
npm run build
```

## 2. Banco no Supabase (uma vez)

1. Crie um projeto em [supabase.com](https://supabase.com) na região **South America (São Paulo)**. Guarde a senha do banco.
2. **Desligue a Data API** (Project Settings → Data API): o TomGuia não usa a API automática do Supabase; todo acesso passa pelo nosso servidor. As tabelas também estão protegidas por RLS caso ela fique ligada.
3. Copie a **connection string direta** (Connect → Direct connection, porta 5432). Se sua rede não tiver IPv6, use a **Session pooler** só para rodar migrações do seu PC.
4. No `.env.local`, troque `DATABASE_URL_ADMIN` por essa string (usuário `postgres`) e rode:

```bash
npm run db:migrar
```

5. No SQL Editor do Supabase, defina a senha do usuário da aplicação (gere uma senha forte e guarde-a num gerenciador):

```sql
alter role tomguia_app with login password 'SENHA-FORTE-DA-APLICACAO';
```

6. Rode `npm run db:seed` com `SEED_ADMIN_EMAIL` = seu e-mail. Isso cria a igreja "Décima IEQ Piraquara" e você como administrador.

## 3. Cloudflare (uma vez)

1. Login no CLI: `npx cf auth login` (abre o navegador).
2. Crie o Hyperdrive apontando para o Supabase **com o usuário `tomguia_app`** e **cache desligado** (o cache de consultas do Hyperdrive não conhece o contexto de igreja/usuário, por isso fica desligado):

```bash
npx wrangler hyperdrive create tomguia-db --caching-disabled \
  --connection-string="postgres://tomguia_app:SENHA-FORTE-DA-APLICACAO@db.SEU-PROJETO.supabase.co:5432/postgres"
```

3. Guarde o `id` que aparece e defina `HYPERDRIVE_ID` (no `.env.local` para deploy pelo PC, ou nas variáveis do Workers Builds).
4. Defina as variáveis de produção:
   - `BETTER_AUTH_URL` = endereço público (ex.: `https://tomguia.rodrigo10ieq.workers.dev` ou o domínio próprio).
   - Segredo: `npx wrangler secret put BETTER_AUTH_SECRET --name tomguia` (valor novo, diferente do de desenvolvimento).
5. Publique: `npm run deploy`.

Valores reais da primeira publicação e o que falta: [publicação](16-publicacao-passos.md). No Supabase gratuito use o **Session pooler** (o host direto é só IPv6) e o usuário `tomguia_app.REF-DO-PROJETO`.

**Atenção antes de abrir para a equipe:** `EMAIL_MODO=console` não envia e-mail em produção, então o login por link ainda não funciona lá. Falta escolher o provedor de e-mail (proposta: Cloudflare Email Service, para manter tudo na Cloudflare). Até isso, o deploy serve para validar que o Worker, o Hyperdrive e o banco conversam.

## 4. Como o isolamento entre igrejas funciona (para quem mexer no código)

1. Toda página da igreja chama `exigirContexto(slug)` (`lib/servidor.ts`): exige login e confere se o usuário é membro; se não for, responde 404.
2. Toda consulta de domínio passa por uma função em `lib/db/*.ts` que **recebe o contexto** e filtra por `igreja_id`.
3. Essas funções rodam dentro de `naIgreja()` (`lib/db/contexto.ts`), que informa ao Postgres o usuário e a igreja da transação.
4. As políticas RLS (`drizzle/0001_rls.sql`) recusam qualquer linha de outra igreja, mesmo que o passo 2 seja esquecido.
5. `tests/isolamento.test.ts` prova isso num Postgres real, inclusive com contexto forjado.

**Ao criar uma tabela nova de domínio:** coluna `igreja_id`, política RLS igual à de `musicas` na migração, funções em `lib/db/` que usam `naIgreja`, e um teste de isolamento. Sem esses quatro itens a tabela não entra.

## 5. Comandos

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor local com recarga (workerd, igual à produção) |
| `npm test` | Testes de regras e de isolamento |
| `npm run typecheck` | Checagem de tipos |
| `npm run build` | Gera o Worker |
| `npm run deploy` | Gera e publica na Cloudflare |
| `npm run db:gerar` | Gera migração a partir de `lib/db/schema.ts` (revise o SQL antes de aplicar) |
| `npm run db:migrar` | Aplica migrações (usa `DATABASE_URL_ADMIN`) |
| `npm run db:seed` | Cria a igreja inicial e o administrador |

Fontes: [vinext](https://github.com/cloudflare/vinext), [Hyperdrive com Supabase](https://developers.cloudflare.com/hyperdrive/examples/connect-to-postgres/postgres-database-providers/supabase/), [Better Auth](https://better-auth.com/docs), [Drizzle](https://orm.drizzle.team/docs/overview).
