# LouvorApp — origem e rastreabilidade

## Fontes efetivamente usadas

1. Relato inicial de Rodrigo, nesta conversa, sobre o sistema de gestão musical.
2. Resposta exploratória do assistente separando música, versão, cantor e execução.
3. Pedido de 2026-12-03 para consolidar documentação em repositório próprio e compartilhar com outra pessoa.
4. Repositório projeto-ideas, branch main: README, AGENTS.md, índice, guias e modelos de PRD/arquitetura/estado.
5. URL de destino fornecida por Rodrigo: Sistema_guia_louvor.

Não foi encontrada pasta do sistema musical na árvore consultada do repositório de ideias. Nenhum Google Docs musical foi lido ou importado. Não houve pesquisa externa de integrações, direitos ou ferramentas.

## Atualização 2026-12-14

Fontes adicionais: relato detalhado de Rodrigo em 2026-12-14 (processo de tirar músicas, tons, BPM, VS, letras, links, escolha, estatísticas, escala, multi-igreja, Next.js); leitura do repositório `site-igreja-10ieq` (decisões de hospedagem, UI e fluxo); consultas a documentação oficial (Next.js 16.5, cotas do YouTube Data API, mudanças de 2026 na Spotify Web API, pausa de projetos gratuitos do Supabase). O projeto "Criação de Sites" não estava acessível diretamente, mas o artefato "Arquitetura do site: hoje x Next.js" (dez/2026), produzido nele, foi lido.

Destino: [requisitos ampliados](12-requisitos-2026-12.md) (RF-11 a RF-63, RNF-07 a RNF-10), [diagnóstico](11-diagnostico-2026-12-14.md), [arquitetura proposta](13-arquitetura-proposta.md), ADR-0003 a ADR-0005.

## Necessidades relatadas e destino documental

| Tema do relato | Onde foi registrado | Tratamento |
| --- | --- | --- |
| Repertório único e lista por culto/data | PRD RF-01/RF-04, SPEC-0001/SPEC-0003 | Necessidade relatada; solução detalhada proposta. |
| Mesma referência do cantor/versão | PRD RF-02, SPEC-0001 | Necessidade relatada; links opcionais. |
| Tom por cantor e evolução do tom | PRD RF-03/RF-05, SPEC-0002 | Necessidade relatada; regra de principal/alternativo proposta. |
| Histórico dos cultos e informações | PRD RF-08, SPEC-0003, ADR-0002 | Necessidade relatada; snapshots são proposta técnica. |
| Escrita própria em graus | PRD RF-06, SPEC-0004, exemplo | Prática relatada; texto livre como hipótese inicial. |
| Consulta rápida ao tocar | PRD RF-07, SPEC-0004 | Necessidade relatada; desenho ainda não validado. |
| Moisés para ensaio | Visão, arquitetura, questões | Uso relatado; integração não confirmada. |
| Letras/cifras e embeds | Roadmap e questões | Ideia exploratória, sem viabilidade afirmada. |
| Escalas e antecedência | Roadmap | Ideia secundária preservada, fora do recorte proposto. |
| Spotify/YouTube | SPEC-0001 e questões | Referência opcional; nenhuma API prometida. |
| Trazer dados do Docs | Roadmap | Importação futura; cópia manual primeiro é proposta. |
| Compartilhar o projeto com outra pessoa | README e handoff | Pedido documental, sem convite enviado. |

## Decisões do responsável nesta etapa

- Separar o projeto em um repositório próprio.
- Disponibilizar documentação útil para outra pessoa e para IA.
- Usar o repositório Sistema_guia_louvor informado.

## Escolhas editoriais do assistente

Nome sugerido LouvorApp; organização dos documentos; IDs de requisitos/regras/specs; primeira entrega candidata; arquitetura candidata; detalhes de snapshots, estados e preferências. Permanecem revisáveis.

## Política de atualização

Quando houver resposta, atualizar a questão correspondente, os documentos afetados e a ADR se necessário. A rastreabilidade deve indicar a decisão e seu contexto sem publicar conversas privadas completas.
