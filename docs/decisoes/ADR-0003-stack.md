# ADR-0003 — stack: Next.js na Cloudflare + banco, login e tempo real

- **Data:** 2026-12-14 (revisada no mesmo dia).
- **Status:** **aceita em 2026-12-14** por Rodrigo: opção 2 do [comparativo](../14-comparativo-arquitetura.md), Cloudflare + Supabase.
- **Autor da proposta:** assistente, a partir da inclinação de Rodrigo por Next.js e da preferência por concentrar os projetos na Cloudflare.
- **Substitui em parte:** ADR-0001 (que deixava a stack em aberto).

## Contexto

O relato de 2026-12-14 confirmou contas individuais, níveis de acesso, múltiplas igrejas na arquitetura, visualização em tempo real, escala e estatísticas. Rodrigo prefere manter os projetos na Cloudflare, onde o site da igreja já está. O estudo "Arquitetura do site: hoje x Next.js" (projeto Criação de Sites) reservou o Next.js para aplicações com login e dados por usuário, publicadas na Cloudflare com vinext.

## Decisão proposta

Comum às duas opções:
- **Next.js 16** (App Router, TypeScript), **Tailwind v4**, **shadcn/ui**.
- Publicado na **Cloudflare Workers com vinext 1.0** (OpenNext como plano B).
- Regras de domínio puras em `lib/dominio/`, independentes de framework e de banco.
- Migrações SQL versionadas no repositório.

A escolher:
- **Opção 2 (recomendada):** Supabase para Postgres, Auth, RLS e Realtime.
- **Opção 1:** tudo na Cloudflare: D1, Better Auth (plugin de organizações) e Durable Objects para tempo real.

## Alternativas descartadas

| Opção | Por quê |
| --- | --- |
| Vercel + Supabase | Tira a aplicação da Cloudflare; plano grátis da Vercel não permite uso comercial. |
| Next.js + NestJS separado | Dois back-ends; NestJS só se justifica com uma API grande consumida por vários clientes. |
| Firebase | Banco de documentos; histórico, estatísticas e relações ficam mais difíceis. |
| Google Docs/planilhas + Apps Script | Não sustenta permissões, multi-igreja nem histórico consistente. |

## Consequências

- Opção 2: dois painéis (Cloudflare e Supabase); RLS exige testes por tabela; projeto grátis pode pausar após 7 dias sem uso (resolvido com cron diário).
- Opção 1: um painel só; isolamento entre igrejas depende da camada de acesso no código e de testes; tempo real e permissões são código nosso.

## Decisão de Rodrigo (2026-12-14)

Opção 2: Next.js na Cloudflare Workers (vinext), com Supabase para Postgres, Auth, RLS e Realtime. A opção 1 fica registrada como alternativa caso o Supabase deixe de servir.

## Próximo passo

Aprovar a [ADR-0004](ADR-0004-multi-igreja-e-acesso.md) (papéis). Depois, a Entrega 0 prova login, isolamento entre duas igrejas de teste, tamanho do Worker e um aviso em tempo real, antes das funcionalidades.
