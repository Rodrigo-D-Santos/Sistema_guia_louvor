# ADR-0003 — stack: Next.js na Cloudflare, Postgres no Supabase, Drizzle e Better Auth

- **Data:** 2026-12-14 (revisada duas vezes no mesmo dia).
- **Status:** **aceita em 2026-12-14** por Rodrigo, na versão abaixo.
- **Autor da proposta:** assistente, ajustada com Rodrigo.
- **Substitui em parte:** ADR-0001 (que deixava a stack em aberto).

## Contexto

O relato de 2026-12-14 confirmou contas individuais, níveis de acesso, múltiplas igrejas na arquitetura, escala e estatísticas. Rodrigo prefere concentrar os projetos na Cloudflare e quer um caminho **padrão de mercado**, que um programador profissional reconheça, sem ficar preso a um fornecedor: programadores com quem conversou não usam Supabase como plataforma completa (Auth + acesso direto do navegador ao banco). O estudo "Arquitetura do site: hoje x Next.js" (projeto Criação de Sites) reservou o Next.js para aplicações com login, publicadas na Cloudflare com vinext.

## Decisão

| Camada | Escolha | Observação |
| --- | --- | --- |
| Aplicação | **Next.js 16** (App Router, TypeScript), **Tailwind v4**, **shadcn/ui** | Front e back-end no mesmo projeto (Server Components, Server Actions, Route Handlers). Sem back-end separado. |
| Hospedagem | **Cloudflare Workers com vinext 1.0** | OpenNext como plano B. Deploy, prévias por PR, domínio e cron na Cloudflare. |
| Banco | **PostgreSQL hospedado no Supabase**, usado **só como banco** | Acessado pelo servidor via **Cloudflare Hyperdrive** (pool de conexões). O Supabase é intercambiável por qualquer Postgres (Neon, RDS, VPS). |
| Schema e migrações | **Drizzle ORM** + drizzle-kit | Schema em TypeScript, migrações SQL versionadas no repositório. |
| Login e sessões | **Better Auth**, com usuários, sessões e contas **no nosso banco** | Link mágico por e-mail e Google. Plugin de organizações avaliado para igreja/membros/papéis. |
| Autorização | Papéis por igreja checados no servidor | Ver ADR-0004. |
| Multi-igreja | `igreja_id` em toda tabela de domínio + **filtro central obrigatório** na camada de acesso a dados + **RLS como reforço** | Ver ADR-0004. |
| Tempo real | **Adiado** | Na Entrega 1, atualizar a tela resolve. Quando entrar: Durable Objects ou outro serviço, a decidir. |
| Regras de domínio | `lib/dominio/`, puras e testadas | Independentes de framework e banco. |

O navegador **nunca** fala direto com o banco: toda leitura e escrita passa pelo servidor Next.js.

## Por que este é o caminho "padrão de mercado"

- Next.js + Postgres + ORM tipado + biblioteca de auth no próprio banco é uma das formas mais comuns de construir SaaS em TypeScript hoje. Qualquer programador React/Node entende o projeto.
- Postgres é o banco relacional mais adotado em produtos novos; o Supabase aqui é só um provedor de Postgres gerenciado (com backup e painel), trocável sem reescrever código.
- Better Auth guarda usuários no nosso banco: não há dependência de um serviço de login externo e os dados das igrejas ficam sob nosso controle.

## Alternativas

| Opção | Por que não |
| --- | --- |
| Supabase completo (Auth, RLS como única barreira, Realtime, cliente no navegador) | Mais rápido de começar, mas acopla a aplicação à plataforma e foge do padrão que Rodrigo quer. |
| Tudo na Cloudflare (D1 + Better Auth + Durable Objects) | Viável; SQLite com limite de 10 GB por banco e sem RLS. Postgres é mais padrão para o SaaS. |
| Vercel + Supabase | Tira a aplicação da Cloudflare; plano grátis da Vercel não permite uso comercial. |
| Next.js + NestJS separado | Dois back-ends; só se justifica com uma API grande consumida por vários clientes (ex.: app nativo). Pode ser extraído depois, pois as regras ficam em `lib/dominio/`. |
| Banco em servidor próprio (VPS) | Exige cuidar de servidor, backup e segurança; Postgres gerenciado entrega o mesmo banco sem essa operação. |

## Consequências

- Mais código próprio que com o Supabase completo: telas e fluxos de login, checagem de papéis e o filtro por igreja. É o custo de não depender da plataforma.
- O filtro central por igreja precisa ser **impossível de esquecer**: a camada de dados só expõe funções que recebem o contexto da igreja. Testes de isolamento entre duas igrejas são obrigatórios.
- RLS como reforço exige que o servidor informe ao Postgres a igreja da requisição (`set_config` dentro da transação) e que a aplicação use um papel de banco sem permissão de ignorar RLS. Detalhar na Entrega 0.
- Projeto Supabase gratuito pode pausar após 7 dias sem atividade; o cron da Cloudflare faz uma consulta leve a cada 6 horas (`worker/index.ts`, desde 2026-12-26).
- Medir o tamanho do Worker (3 MB no grátis, 10 MB no pago) já no esqueleto.

## Próximo passo

Entrega 0: esqueleto Next.js + vinext na Cloudflare, Hyperdrive → Postgres do Supabase, Drizzle com a primeira migração, Better Auth com login por e-mail, duas igrejas de teste e teste automatizado provando que uma não lê dados da outra.
