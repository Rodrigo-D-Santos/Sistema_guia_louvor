# ADR-0003 — stack: Next.js + Supabase

- **Data:** 2026-12-14.
- **Status:** proposta; aguardando aprovação do Rodrigo.
- **Autor da proposta:** assistente, a partir da inclinação de Rodrigo por Next.js.
- **Substitui em parte:** ADR-0001 (que deixava a stack em aberto).

## Contexto

O relato de 2026-12-14 confirmou contas individuais, níveis de acesso, múltiplas igrejas na arquitetura, visualização em tempo real, escala e estatísticas. Isso exige banco relacional, autenticação, autorização no servidor e algum mecanismo de tempo real. Rodrigo aprende construindo e mantém sozinho; menos peças é uma vantagem real.

## Decisão proposta

- **Next.js 16** (App Router, TypeScript), **Tailwind v4**, **shadcn/ui**.
- **Supabase**: Postgres, Auth (link mágico + Google), Row Level Security, Realtime.
- Migrações SQL versionadas no repositório; tipos TypeScript gerados do schema.
- Regras de domínio puras em `lib/dominio/`, independentes de framework.
- Hospedagem inicial na **Vercel**; manter o código sem APIs exclusivas da Vercel para permitir **Cloudflare** depois.

## Alternativas

| Opção | Por que não agora |
| --- | --- |
| Neon + Drizzle + Better Auth | Bom e portável, mas exige montar autenticação, autorização e tempo real à mão. |
| Cloudflare D1 + Workers | Alinhado ao site e barato, mas SQLite sem RLS; isolamento entre igrejas depende só do código. |
| Firebase | Banco de documentos; histórico, estatísticas e relações ficam mais difíceis. |
| Google Docs/planilhas + Apps Script | Não sustenta permissões, multi-igreja nem histórico consistente. |

## Consequências

- Dependência do Supabase como plataforma; mitigada porque o banco é Postgres padrão (dá para exportar e rodar em outro lugar) e as regras de negócio ficam fora dele.
- RLS precisa de testes próprios: cada tabela nova nasce com política e teste.
- Projeto gratuito pode pausar após 7 dias de inatividade.

## Condição para adotar

Rodrigo aprovar esta ADR e a [ADR-0004](ADR-0004-multi-igreja-e-acesso.md). Depois, criar o esqueleto do projeto com uma tela e uma tabela, ponta a ponta, antes de construir funcionalidades.
