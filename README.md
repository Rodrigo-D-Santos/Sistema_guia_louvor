# LouvorApp — sistema de gestão musical para louvor

**Nome provisório:** LouvorApp (antes TomGuia). O nome do repositório é `Sistema_guia_louvor`; a marca final ainda será definida. URL, Worker e papel do banco mantêm o identificador técnico `tomguia`.

Um lugar para organizar o repertório, preparar as músicas de cada culto, lembrar o tom de cada cantor e consultar anotações práticas de execução, inclusive em graus.

**Estado: Entrega 0 (fundação) implementada em 2026-12-14:** login, igrejas, papéis, isolamento entre igrejas testado e a primeira tela (músicas). Em 2026-12-14 o escopo foi ampliado (ver [requisitos ampliados](docs/12-requisitos-2026-12.md)) e foi decidida a stack: Next.js na Cloudflare, Postgres (Supabase só como banco), Drizzle e Better Auth ([ADR-0003](docs/decisoes/ADR-0003-stack.md)), com multi-igreja ([ADR-0004](docs/decisoes/ADR-0004-multi-igreja-e-acesso.md)). O conteúdo consolida as necessidades relatadas por Rodrigo e acrescenta propostas identificadas como tais. A publicação destes documentos não significa aprovação do escopo, da arquitetura ou das specs para implementação.

## O problema em uma situação

Hoje, as anotações em graus ficam em um Google Docs. A cada culto, é criado outro documento e as músicas são copiadas. A equipe começou a usar o Moisés para ensaiar. Falta centralizar o repertório e guardar a relação entre música, versão, cantor, tom e execução no culto.

O resultado esperado é cadastrar uma referência uma vez, reaproveitar suas anotações nos cultos seguintes e recuperar o tom adequado à pessoa, preservando o que foi usado em cada ocasião.

## Leia nesta ordem

| Documento | Para que serve |
| --- | --- |
| [Estado](docs/00-estado.md) | Saber o que existe e o que falta decidir. |
| [Visão](docs/01-visao.md) | Entender público, dores e objetivo. |
| [PRD](docs/02-prd.md) | Avaliar a proposta de primeira entrega. |
| [Regras de negócio](docs/06-regras-de-negocio.md) | Conferir comportamentos e exceções. |
| [Modelo conceitual](docs/07-modelo-de-dados.md) | Separar música, versão, anotação e execução. |
| [Arquitetura](docs/03-arquitetura.md) | Comparar caminhos e identificar decisões técnicas abertas. |
| [Specs](docs/specs/README.md) | Ler comportamentos com critérios de aceite. |
| [Roadmap](docs/04-roadmap.md) | Entender a sequência sugerida, sem prazos inventados. |
| [Handoff](docs/05-handoff.md) | Retomar com outra pessoa ou IA. |
| [Questões abertas](docs/08-questoes-abertas.md) | Decidir o que muda o produto antes de construir. |
| [Origem das ideias](docs/09-origem-e-rastreabilidade.md) | Distinguir relato, sugestão e decisão. |
| [Validação](docs/10-plano-de-validacao.md) | Testar a utilidade com situações reais. |
| [Diagnóstico 2026-12-14](docs/11-diagnostico-2026-12-14.md) | Resumo do que existe, decisões herdadas e caminhos. |
| [Requisitos ampliados](docs/12-requisitos-2026-12.md) | Relato mais recente: tirar em graus, BPM, VS, links, escala, estatísticas, multi-igreja. |
| [Arquitetura proposta](docs/13-arquitetura-proposta.md) | Next.js, multi-igreja, papéis e custos. |
| [Comparativo de arquitetura](docs/14-comparativo-arquitetura.md) | Tudo na Cloudflare x Cloudflare + Supabase x Vercel, com recomendação. |
| [Configuração e deploy](docs/15-configuracao-e-deploy.md) | Rodar no PC, Supabase, Hyperdrive, publicar e como o isolamento funciona. |
| [Publicação: passos](docs/16-publicacao-passos.md) | O que já está criado em produção e o que falta (senha, Hyperdrive, deploy, login). |

## Primeira entrega proposta

- Repertório com músicas e referências de versão.
- Pessoas/cantores e tons preferidos por música e versão.
- Cultos com lista ordenada, cantor e tom de cada item.
- Anotações reutilizáveis em texto simples, incluindo graus.
- Consulta rápida do repertório do culto e histórico preservado.
- Links opcionais para referências e ferramentas externas.

Escalas, processamento de áudio, catálogo automático de letras/cifras e integrações profundas não são dependências propostas da primeira entrega. Veja o [PRD](docs/02-prd.md).

## Para quem vai desenvolver

Leia [AGENTS.md](AGENTS.md). O [CLAUDE.md](CLAUDE.md) aponta para as mesmas instruções, sem criar regras paralelas. Como rodar, testar e publicar: [configuração e deploy](docs/15-configuracao-e-deploy.md).

```bash
npm install
cp .env.example .env.local   # preencha
npm run db:migrar && npm run db:seed
npm run dev                  # http://localhost:5173
npm test
```

Código: `app/` (telas Next.js), `lib/dominio/` (regras puras), `lib/db/` (schema Drizzle e acesso por igreja), `lib/auth/` (Better Auth), `drizzle/` (migrações, incluindo RLS), `tests/`.

## Origem e colaboração

Documentação consolidada em 2026-12-03 a partir da conversa sobre o sistema musical. A consulta ao [repositório de ideias](https://github.com/Rodrigo-D-Santos/projeto-ideas) encontrou modelos documentais, mas nenhuma pasta musical na branch consultada. Esta é a primeira consolidação identificada.

Para propor mudanças, siga [CONTRIBUTING.md](CONTRIBUTING.md). Não foi escolhida uma licença de distribuição; nenhum arquivo LICENSE foi incluído. Os exemplos são fictícios e não contêm letras de músicas.
