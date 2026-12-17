# LouvorApp — arquitetura proposta (Next.js, banco, autenticação, multi-igreja)

**Status:** 2026-12-14, alinhado à [ADR-0003](decisoes/ADR-0003-stack.md) aceita (Next.js na Cloudflare, Postgres no Supabase só como banco, Drizzle, Better Auth, tempo real adiado). O raciocínio da escolha está no [comparativo](14-comparativo-arquitetura.md). Onde divergirem, a ADR-0003 prevalece. Substitui a avaliação genérica de [03-arquitetura](03-arquitetura.md). Decisões formais em [ADR-0003](decisoes/ADR-0003-stack.md), [ADR-0004](decisoes/ADR-0004-multi-igreja-e-acesso.md) e [ADR-0005](decisoes/ADR-0005-cifra-em-graus.md).

## 1. O que a arquitetura precisa garantir

Derivado dos [requisitos](12-requisitos-2026-12.md):

1. **Relações ricas** (música ↔ versão ↔ cantor ↔ tom ↔ culto ↔ escala) e consultas de histórico → banco **relacional**.
2. **Várias pessoas com contas e níveis de acesso** → autenticação + autorização no servidor.
3. **Várias igrejas sem misturar dados**, mesmo começando com uma → isolamento por igreja no banco.
4. **Ver mudanças ao vivo** no repertório → tempo real.
5. **Modo palco rápido e legível**, com internet ruim → leitura em cache no aparelho.
6. **Custo zero para uma igreja**, previsível ao vender.
7. **Mantível por uma pessoa** que aprende construindo, com ajuda de IA.

## 2. Visão geral

```
 Celular / tablet / notebook (PWA instalável)
 ┌───────────────────────────────────────────────────────────┐
 │ Next.js (App Router) · React · Tailwind · shadcn/ui        │
 │  Telas: Repertório · Culto · Modo palco · Escala · Dados   │
 │  Cache do culto publicado para leitura sem rede (fase 2)   │
 └──────────────┬────────────────────────────────────────────┘
                │ Server Actions / Route Handlers (HTTPS)
 ┌──────────────▼────────────────────────────────────────────┐
 │ Servidor Next.js (vinext) · Cloudflare Workers             │
 │  - Better Auth (login, sessões, papéis)                    │
 │  - regras de negócio (lib/dominio) e validação (Zod)       │
 │  - camada de dados: filtro obrigatório por igreja_id       │
 │  - oEmbed YouTube/Spotify                                  │
 └──────────────┬────────────────────────────────────────────┘
                │ Drizzle ORM → Cloudflare Hyperdrive (pool)
 ┌──────────────▼────────────────────────────────────────────┐
 │ PostgreSQL (hospedado no Supabase, usado só como banco)    │
 │  toda tabela de domínio tem igreja_id                      │
 │  RLS como reforço: igreja da requisição via set_config     │
 └───────────────────────────────────────────────────────────┘
```

## 3. Stack recomendada e o porquê

| Camada | Escolha | Por quê | Alternativa |
| --- | --- | --- | --- |
| Framework | **Next.js 16** (App Router, TypeScript) | Front e back no mesmo projeto; Server Components deixam o modo palco leve; o ecossistema React/shadcn já é usado no site da igreja. Versão estável atual: 16.5 (2026-12-02). | Astro (ótimo para sites, fraco para app com muito estado e login). |
| UI | **Tailwind v4 + shadcn/ui** | Mesmo padrão do `site-igreja-10ieq`; componentes ficam no repo e são editáveis. | — |
| Banco | **PostgreSQL hospedado no Supabase**, só como banco, acessado via **Cloudflare Hyperdrive** | Relacional, SQL padrão, portável para qualquer Postgres; o navegador nunca acessa o banco. | Neon, RDS (mesmo banco, outro provedor). |
| Autenticação | **Better Auth**, usuários e sessões no nosso banco (link mágico e Google) | Padrão de mercado, sem depender de serviço de login externo. | Supabase Auth (descartado: acopla à plataforma). |
| Autorização | **Filtro central obrigatório por igreja + checagem de papel no servidor + RLS como reforço** | Duas camadas: um esquecimento no código ainda é barrado pelo banco. | Só no código. |
| Tempo real | **Adiado** | Na Entrega 1, atualizar a tela resolve; reavaliar depois (Durable Objects ou outro). | — |
| Acesso a dados | **Drizzle ORM** + drizzle-kit, migrações SQL versionadas no repo | Schema tipado em TypeScript, SQL legível, sem prender a um fornecedor. | Prisma. |
| Validação | **Zod** | Mesmo schema valida formulário e servidor. | — |
| Testes | **Vitest** (regras: tons, graus, histórico) + **Playwright** (fluxos) + testes de isolamento entre igrejas | As regras de tom/histórico/isolamento são onde mais dói errar. | — |
| Hospedagem | **Cloudflare Workers com vinext 1.0** (OpenNext como plano B) | Mesmo lugar e fluxo do site da igreja; plano grátis permite uso comercial; vinext roda Next.js em produção. | Vercel (descartada: ver comparativo). |
| PWA / offline | Manifesto + service worker com cache **somente leitura** do culto publicado (fase 2) | Resolve o "internet caiu no meio do culto" sem sincronização complexa. | App nativo (desnecessário agora). |

**Por que não ficar no Astro do site?** O site é conteúdo público e quase estático. O LouvorApp é um aplicativo com login, permissões, formulários e dados que mudam toda semana. Misturar os dois prejudicaria os dois. São produtos diferentes, que podem compartilhar o visual (tokens/shadcn) e, no futuro, uma página pública "Louvor" do site pode ler dados do LouvorApp.

## 4. Multi-igreja (multi-tenant)

**Modelo: banco único, schema único, coluna `igreja_id` em toda tabela de domínio, filtro central obrigatório no servidor e RLS como reforço.**

- Por que não um banco por igreja? Para dezenas ou centenas de igrejas pequenas, multiplicaria custo, migrações e backups. Schema único é o padrão para SaaS desse porte.
- Como funciona: tabela `membros (igreja_id, usuario_id, papel)`. O servidor resolve a igreja e o papel do usuário a cada requisição; a camada de dados (`lib/db`) só expõe funções que exigem esse contexto e sempre filtram por `igreja_id`. Na mesma transação, o servidor informa a igreja ao Postgres (`set_config`), e as políticas RLS recusam qualquer linha de outra igreja, caso o código erre.
- A URL carrega a igreja: `/[igreja]/repertorio`, `/[igreja]/cultos/...`. Facilita quem participa de duas igrejas e deixa um futuro subdomínio (`decima.tomguia.app`) como simples ajuste.
- Começa com uma igreja cadastrada manualmente. Cadastro público, planos e cobrança entram só com a decisão de vender, sem mudar o modelo.

Papéis definidos em [ADR-0004](decisoes/ADR-0004-multi-igreja-e-acesso.md).

## 5. Modelo de dados (esboço físico)

Evolução do [modelo conceitual](07-modelo-de-dados.md). Nomes em português; toda tabela abaixo de `igrejas` tem `igreja_id`, `criado_em`, `criado_por`.

| Grupo | Tabelas |
| --- | --- |
| Conta e acesso | `igrejas`, tabelas do Better Auth (`user`, `session`, `account`, `verification`), `membros` (papel por igreja), `convites` |
| Pessoas | `pessoas` (integrante; pode existir sem conta), `pessoa_funcoes` (vocal, teclado…), `indisponibilidades` |
| Repertório | `musicas`, `versoes` (artista/referência, tom original, BPM, compasso, estado de "tirada", como foi tirada, quem tirou), `links` (youtube/spotify/outro, título, capa), `etiquetas` + `musica_etiquetas` (estilo, tema) |
| Conteúdo musical | `anotacoes` (cifra em graus) + `anotacao_revisoes`, `letras` + `letra_revisoes`, `estruturas` (mapa: intro, verso…) |
| Tons | `preferencias_tom` (pessoa × versão, principal/alternativo), `preferencia_tom_historico` |
| Culto | `cultos` (data, responsável, estado rascunho/publicado/encerrado, revisão), `culto_itens` (posição, versão, cantor, tom planejado, tom executado, revisão de anotação/letra usada, observação de VS), `culto_snapshots` |
| Escala | `escalas` (mês), `escala_vagas` (culto × função), `escala_alocacoes` (pessoa, confirmado?) |
| Auditoria | `alteracoes` (quem mudou o quê, quando) |

Estatísticas (RF-50/51) saem de consultas/visões sobre `culto_itens` de cultos encerrados; não precisam de tabela própria no início.

## 6. Decisões de comportamento que a arquitetura assume

- **Tempo real é para ver, não para coeditar.** Cada item tem `revisao`; salvar sobre revisão antiga avisa conflito (bloqueio otimista). Edição de texto simultânea estilo Google Docs não entra.
- **Histórico por snapshot** no encerramento, em transação (ADR-0002 continua válida).
- **Nada de áudio armazenado.** Players por embed oficial; links por oEmbed.
- **Links rápidos (RF-21)** em três níveis, do mais simples ao mais caro:
  1. Botão "procurar no YouTube/Spotify" que abre a busca já preenchida (sem API, sem custo).
  2. Colar o link: o servidor consulta o oEmbed público e preenche título e capa.
  3. Busca dentro do sistema via YouTube Data API (cota de 100 buscas/dia por projeto). Spotify Web API só se valer a pena, dadas as restrições de 2026.

## 7. Estrutura do repositório quando o código começar

```
Sistema_guia_louvor/
├─ docs/                    ← continua sendo a fonte de verdade do produto
├─ app/                     ← Next.js App Router
│  ├─ (auth)/entrar/
│  └─ [igreja]/repertorio · cultos · palco · escala · dados · config
├─ components/ui/           ← shadcn
├─ lib/dominio/             ← regras puras e testáveis (tons, graus, snapshots)
├─ lib/db/                  ← schema Drizzle, conexão via Hyperdrive, filtro por igreja
├─ lib/auth/                ← configuração do Better Auth e papéis
├─ drizzle/                 ← migrações SQL versionadas, incluindo políticas RLS
├─ scripts/seed.ts          ← dados fictícios para desenvolvimento
└─ tests/                   ← unidade, isolamento entre igrejas e e2e
```

`lib/dominio/` não conhece Next.js nem o banco. Isso mantém as regras do louvor testáveis e sobrevivendo a uma troca de framework.

## 8. Custos esperados (a confirmar na hora de contratar)

| Fase | Custo |
| --- | --- |
| Uma igreja, piloto | R$ 0: Supabase Free + Cloudflare Workers Free. Atenção: projeto Supabase gratuito pode ser **pausado após 7 dias de baixa atividade** ([fonte](https://supabase.com/docs/guides/platform/free-project-pausing)); com uso semanal isso não deve ocorrer, e um agendamento de "ping" resolve. |
| Vender | Supabase Pro e Cloudflare Workers Paid (US$ 5/mês). Valores a conferir na página oficial no momento. |
| Domínio | ~R$ 40/ano (.com.br) ou outro TLD. |

## 9. O que fica fora desta proposta

Aplicativo nativo, sincronização offline com edição, integração com DAW/software de VS, catálogo de cifras/letras compartilhado entre igrejas, cobrança.
