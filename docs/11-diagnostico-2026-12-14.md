# LouvorApp — diagnóstico de 2026-12-14

**Status:** leitura do que existe, feita antes de decidir a stack. Nada aqui é implementação.

## 1. Onde está cada coisa

| Repositório | O que é | Relação com o sistema musical |
| --- | --- | --- |
| `Sistema_guia_louvor` (este) | Documentação do LouvorApp: visão, PRD, regras, modelo conceitual, 4 specs, 2 ADRs. Sem código. | É a base do sistema musical. Toda a definição de produto está aqui. |
| `site-igreja-10ieq` | Site institucional da Décima IEQ (Astro + React/shadcn em ilhas + Tailwind v4 + GSAP, Cloudflare Workers, Apps Script do Google como fonte de dados, painel Sveltia CMS). | Não tem nada do sistema musical. Serve como **fonte de padrões e decisões de infraestrutura** já testadas pelo Rodrigo. |
| Projeto "Criação de Sites" (Claude) | Conversa onde foram discutidas decisões de arquitetura. | A conversa não é acessível daqui, mas o artefato "Arquitetura do site: hoje x Next.js" foi lido: Next.js reservado para aplicações com login, publicado na Cloudflare com vinext; Hono + D1 como back-end nativo. Ver [comparativo](14-comparativo-arquitetura.md). |

## 2. O que já existe neste repositório (consolidado em 2026-12-03)

**Bem resolvido e que vale manter:**

- **Separação do domínio musical**, que é o ponto mais valioso da documentação: composição ≠ versão/arranjo ≠ anotação ≠ preferência vocal ≠ execução no culto.
- **Quatro significados de tom**: original, preferido (por cantor e versão), planejado (no culto) e executado. Isso responde diretamente à dor do "tom de cada pessoa em cada música".
- **Histórico imutável**: culto encerrado guarda um snapshot; mudar cadastro não reescreve o passado (ADR-0002).
- **Ciclo do culto**: rascunho → publicado → encerrado, com duplicação de culto anterior.
- **Anotação em graus como texto livre**, sem forçar um editor que atrapalhe a escrita atual.
- **Regras de cuidado**: não inferir tom, não converter graus por suposição, não coletar letras/cifras/áudio de terceiros, autorização sempre no servidor.

**Deixado em aberto de propósito (e que a mensagem de 2026-12-14 responde em parte):**

| Questão | Situação em 2026-12-03 | O que a mensagem nova diz |
| --- | --- | --- |
| Q-01 Uso pessoal ou contas da equipe | Aberta | **Contas individuais** para todos os integrantes. |
| Q-02 Offline no culto | Aberta | Não mencionado. Continua aberta. |
| Q-03 Notas pessoais ou da equipe | Aberta | **Compartilhadas**: "os músicos podem ir vendo e se ajudando". Pessoal fica como possibilidade. |
| Q-04 Quem altera tons e monta cultos | Aberta | Organizador monta; **tom pode ser preenchido por organizador, músico ou cantor**. Níveis de acesso desejados. |
| Q-06 Recorte da primeira entrega | Aberta | O escopo cresceu: escala, links fáceis, letras, estatísticas, busca por estilo/tema, apoio ao VS. |
| Q-12 Uma ou várias igrejas | "Não modelar multiempresa por antecipação" | **Mudou**: uma igreja no começo, mas a arquitetura deve permitir vender para outras sem refazer. |
| Q-13 Stack | Aberta | Inclinação para **Next.js + banco + autenticação**. |

**Itens que estavam "fora do recorte" e agora foram pedidos:** escalas, links YouTube/Spotify fáceis de achar, letras para cantores, estatísticas e histórico de músicas tocadas, filtros por estilo/tema, visão em tempo real das mudanças, múltiplas igrejas.

## 3. O que falta decidir

1. **Escopo do MVP** dentro do escopo total, que agora é bem maior (proposta de fatiamento em [requisitos](12-requisitos-2026-12.md) e [roadmap](04-roadmap.md)).
2. **Stack** (proposta em [ADR-0003](decisoes/ADR-0003-stack.md)).
3. **Modelo multi-igreja e papéis** (proposta em [ADR-0004](decisoes/ADR-0004-multi-igreja-e-acesso.md)).
4. **Formato da cifra em graus**: só texto livre ou texto com marcação leve que permita mostrar os acordes no tom do culto (proposta em [requisitos](12-requisitos-2026-12.md), RF-20).
5. **Offline** (Q-02) e **política de edição** de tom e notas (quem pode, se fica registrado quem mudou).
6. **Letras**: digitadas pela própria igreja, privadas por igreja. Precisa de cuidado jurídico antes de vender (ver riscos).
7. **Amostra real** das anotações do Rodrigo (Q-05), que continua sendo o insumo mais importante para o editor.

## 4. Decisões herdadas do site da igreja (e do projeto "Criação de Sites")

Lido em `site-igreja-10ieq/docs/ARQUITETURA.md`, `HOSPEDAGEM-CLOUDFLARE.md`, `REACT-SHADCN.md` e `CMS.md`:

| Decisão no site | Vale para o sistema musical? |
| --- | --- |
| Cloudflare (Workers + Static Assets) como hospedagem padrão, grátis, com prévias por PR | **Sim, como opção de hospedagem.** Next.js roda lá via adaptador; ver ADR-0003. |
| React + **shadcn/ui** + Tailwind v4 com tokens de cor | **Sim, direto.** É o mesmo ecossistema do Next.js. Os componentes e o jeito de trabalhar se reaproveitam. |
| Fluxo branch → PR → prévia → merge; `main` = produção | **Sim.** |
| Documentação em português, decisões datadas | **Sim**, já é o padrão deste repo. |
| "Para clientes: domínio no nome do cliente, cobra-se criação + manutenção" | **Ajuda na visão de venda.** Num SaaS, a cobrança passa a ser assinatura por igreja. |
| Dados no Google (Agenda, Drive) via Apps Script + cache | **Não.** O sistema musical precisa de banco relacional com permissões por pessoa; planilha/Apps Script não sustenta multi-igreja nem controle de acesso. |
| Sveltia CMS (conteúdo em JSON no Git) | **Não.** Serve para conteúdo editorial raro, não para dados que muitas pessoas editam toda semana. |

Pela máquina do Rodrigo há sinais de uso anterior de **Supabase** e **Cloudflare** (pastas de configuração). A proposta de stack aproveita isso.

## 5. Caminhos possíveis (resumo)

| Caminho | Quando faz sentido |
| --- | --- |
| A. Next.js na Cloudflare + Supabase (Postgres, Auth, RLS, Realtime) | **Recomendado** (ver [comparativo](14-comparativo-arquitetura.md)). Menos peças para montar; isolamento por igreja garantido no banco; tempo real pronto. |
| B. Next.js + Postgres gerenciado (Neon) + Drizzle + Better Auth | Mais controle e portabilidade; mais coisas para montar e manter sozinho. |
| C. Tudo na Cloudflare: Next.js + D1 + Better Auth + Durable Objects | Viável e alinhado ao site; permissões, isolamento e tempo real ficam por conta do código. Segunda opção. |
| D. Continuar em Google Docs/planilha | Não atende histórico, tons por pessoa, escala e multi-igreja. Descartado como produto, útil só como fonte para importar. |

Detalhes, prós e contras em [arquitetura proposta](13-arquitetura-proposta.md).

> **Decisão final (2026-12-14):** Next.js na Cloudflare, Postgres no Supabase usado só como banco, Drizzle e Better Auth. Ver [ADR-0003](decisoes/ADR-0003-stack.md).
