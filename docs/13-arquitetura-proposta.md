# TomGuia — arquitetura proposta (Next.js, banco, autenticação, multi-igreja)

**Status:** proposta de 2026-12-14 para aprovação do Rodrigo. **Revisão do mesmo dia:** a hospedagem passou para a Cloudflare (vinext) e o banco ficou entre Supabase e D1; ver o [comparativo](14-comparativo-arquitetura.md), que prevalece sobre este documento onde divergirem. Substitui a avaliação genérica de [03-arquitetura](03-arquitetura.md) quando aprovada. Decisões formais em [ADR-0003](decisoes/ADR-0003-stack.md), [ADR-0004](decisoes/ADR-0004-multi-igreja-e-acesso.md) e [ADR-0005](decisoes/ADR-0005-cifra-em-graus.md).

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
 └──────────────┬───────────────────────────┬────────────────┘
                │ Server Actions / rotas    │ Realtime (WebSocket)
 ┌──────────────▼──────────────┐   ┌────────▼──────────────────┐
 │ Servidor Next.js (vinext)   │   │ Supabase Realtime         │
 │ Cloudflare Workers          │   │ avisa "culto X mudou"     │
 │ - regras de negócio         │   └────────▲──────────────────┘
 │ - validação (Zod)           │            │
 │ - oEmbed YouTube/Spotify    │            │
 └──────────────┬──────────────┘            │
                │ SQL (sessão do usuário)   │
 ┌──────────────▼───────────────────────────┴────────────────┐
 │ Supabase: Postgres + Auth + RLS (+ Storage, se precisar)   │
 │  toda tabela de domínio tem igreja_id                      │
 │  RLS: "só vejo linhas das igrejas de que sou membro"       │
 └───────────────────────────────────────────────────────────┘
```

## 3. Stack recomendada e o porquê

| Camada | Escolha | Por quê | Alternativa |
| --- | --- | --- | --- |
| Framework | **Next.js 16** (App Router, TypeScript) | Front e back no mesmo projeto; Server Components deixam o modo palco leve; o ecossistema React/shadcn já é usado no site da igreja. Versão estável atual: 16.5 (2026-12-02). | Astro (ótimo para sites, fraco para app com muito estado e login). |
| UI | **Tailwind v4 + shadcn/ui** | Mesmo padrão do `site-igreja-10ieq`; componentes ficam no repo e são editáveis. | — |
| Banco | **Postgres (Supabase)** | Relacional, SQL padrão, consultas de estatística simples, portável para qualquer Postgres. | Neon (só banco), Cloudflare D1 (SQLite). |
| Autenticação | **Supabase Auth** (link mágico por e-mail e Google) | Integra com o RLS: o banco sabe quem é o usuário em cada consulta. Sem senha para o integrante esquecer. | Better Auth / Auth.js (mais código para manter). |
| Autorização | **RLS do Postgres + checagem nas Server Actions** | Duas camadas: mesmo um bug no código não vaza dados de outra igreja. | Só no código (um esquecimento vaza dados). |
| Tempo real | **Supabase Realtime** | Avisa as telas quando o culto muda; sem montar servidor de WebSocket. | Recarregar a cada X segundos. |
| Acesso a dados | **Cliente Supabase tipado** (tipos gerados do schema) + **migrações SQL versionadas** no repo (`supabase/migrations`) | RLS funciona naturalmente com o cliente Supabase; as migrações ficam no Git. | Drizzle ORM (bom, mas exige cuidado extra para RLS). |
| Validação | **Zod** | Mesmo schema valida formulário e servidor. | — |
| Testes | **Vitest** (regras: tons, graus, histórico) + **Playwright** (fluxos) + testes de RLS no banco | As regras de tom/histórico/isolamento são onde mais dói errar. | — |
| Hospedagem | **Cloudflare Workers com vinext 1.0** (OpenNext como plano B) | Mesmo lugar e fluxo do site da igreja; plano grátis permite uso comercial; vinext roda Next.js em produção. | Vercel (descartada: ver comparativo). |
| PWA / offline | Manifesto + service worker com cache **somente leitura** do culto publicado (fase 2) | Resolve o "internet caiu no meio do culto" sem sincronização complexa. | App nativo (desnecessário agora). |

**Por que não ficar no Astro do site?** O site é conteúdo público e quase estático. O TomGuia é um aplicativo com login, permissões, formulários e dados que mudam toda semana. Misturar os dois prejudicaria os dois. São produtos diferentes, que podem compartilhar o visual (tokens/shadcn) e, no futuro, uma página pública "Louvor" do site pode ler dados do TomGuia.

## 4. Multi-igreja (multi-tenant)

**Modelo: banco único, schema único, coluna `igreja_id` em toda tabela de domínio, isolamento por RLS.**

- Por que não um banco por igreja? Para dezenas ou centenas de igrejas pequenas, multiplicaria custo, migrações e backups. Schema único é o padrão para SaaS desse porte.
- Como funciona: tabela `membros (igreja_id, usuario_id, papel)`. Cada política RLS diz "a linha é visível se `igreja_id` está entre as igrejas de que o usuário é membro" e, para escrita, "se o papel permite".
- A URL carrega a igreja: `/[igreja]/repertorio`, `/[igreja]/cultos/...`. Facilita quem participa de duas igrejas e deixa um futuro subdomínio (`decima.tomguia.app`) como simples ajuste.
- Começa com uma igreja cadastrada manualmente. Cadastro público, planos e cobrança entram só com a decisão de vender, sem mudar o modelo.

Papéis propostos em [ADR-0004](decisoes/ADR-0004-multi-igreja-e-acesso.md).

## 5. Modelo de dados (esboço físico)

Evolução do [modelo conceitual](07-modelo-de-dados.md). Nomes em português; toda tabela abaixo de `igrejas` tem `igreja_id`, `criado_em`, `criado_por`.

| Grupo | Tabelas |
| --- | --- |
| Conta e acesso | `igrejas`, `usuarios` (Supabase Auth), `membros` (papel por igreja), `convites` |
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
├─ lib/supabase/            ← clientes servidor/navegador, tipos gerados
├─ supabase/migrations/     ← SQL versionado, incluindo políticas RLS
├─ supabase/seed.sql        ← dados fictícios para desenvolvimento
└─ tests/                   ← unidade, RLS e e2e
```

`lib/dominio/` não conhece Next.js nem Supabase. Isso mantém as regras do louvor testáveis e sobrevivendo a uma troca de framework.

## 8. Custos esperados (a confirmar na hora de contratar)

| Fase | Custo |
| --- | --- |
| Uma igreja, piloto | R$ 0: Supabase Free + Cloudflare Workers Free. Atenção: projeto Supabase gratuito pode ser **pausado após 7 dias de baixa atividade** ([fonte](https://supabase.com/docs/guides/platform/free-project-pausing)); com uso semanal isso não deve ocorrer, e um agendamento de "ping" resolve. |
| Vender | Supabase Pro e Cloudflare Workers Paid (US$ 5/mês). Valores a conferir na página oficial no momento. |
| Domínio | ~R$ 40/ano (.com.br) ou outro TLD. |

## 9. O que fica fora desta proposta

Aplicativo nativo, sincronização offline com edição, integração com DAW/software de VS, catálogo de cifras/letras compartilhado entre igrejas, cobrança.
