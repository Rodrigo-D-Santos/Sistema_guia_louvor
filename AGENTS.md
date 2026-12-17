# Orientações para agentes — LouvorApp

## Contexto e leitura obrigatória

Este repositório contém o planejamento e o código do LouvorApp, sistema musical para equipes de louvor. A Entrega 0 (fundação: login, igrejas, papéis, isolamento, primeira tela) foi implementada em 2026-12-14. Stack na ADR-0003; como rodar em docs/15-configuracao-e-deploy.md.

Antes de editar, leia:
1. README.md, docs/00-estado.md e docs/11-diagnostico-2026-12-14.md.
2. docs/05-handoff.md e docs/08-questoes-abertas.md.
3. O PRD, a regra e a spec relacionados à tarefa.
4. As ADRs pertinentes em docs/decisoes/.

## Fonte de verdade e maturidade

- Use os documentos versionados e a instrução mais recente do responsável.
- Distinga necessidade relatada, proposta do assistente, hipótese e decisão aprovada.
- As specs iniciais são rascunhos. Não afirme que Rodrigo aprovou perfis de acesso, stack, offline ou regras detalhadas.
- Não transforme um pedido de documentação em implementação.
- Antes da primeira implementação, resolva as perguntas bloqueadoras e registre as decisões necessárias.
- Não prometa APIs, embeds, licenças, preços ou integrações sem verificar fontes oficiais na ocasião.
- LouvorApp é o nome provisório (2026-12-15; antes, TomGuia). Sistema_guia_louvor é o nome do repositório. Identificadores técnicos continuam com o nome antigo para não quebrar a produção: Worker `tomguia` e sua URL, papel `tomguia_app` do Postgres, projeto do Supabase "TomGuia".

## Regras que protegem o domínio

- Separe composição, versão/arranjo, anotação, preferência vocal e execução no culto.
- Não confunda tom original, preferido, planejado e efetivamente executado.
- Não altere retroativamente cultos encerrados ao mudar cadastros.
- Não converta automaticamente graus nem infira tonalidade sem uma futura spec validada. A [ADR-0005](docs/decisoes/ADR-0005-cifra-em-graus.md) propõe conversão só de trechos marcados e só na exibição; enquanto não for aprovada, vale a regra acima.
- Preserve a escrita original das anotações; use exemplos sintéticos em fixtures.
- Não implemente coleta de letras, cifras ou áudio de terceiros por suposição.
- Controle acesso no servidor se houver uso compartilhado; ocultar botões não é autorização.
- Uso compartilhado com contas individuais foi confirmado em 2026-12-14. A ADR-0004 (aceita) define isolamento por igreja desde o início: `igreja_id`, filtro central obrigatório na camada de dados e RLS como reforço. Stack na ADR-0003 (aceita).
- O relato de 2026-12-14 ([requisitos ampliados](docs/12-requisitos-2026-12.md)) prevalece sobre documentos anteriores onde divergirem.

## Código

- Toda tabela de domínio nova: `igreja_id`, política RLS na migração, acesso só por funções em `lib/db/` que usam `naIgreja`, e teste de isolamento.
- Permissões por ação em `lib/dominio/permissoes.ts`; nunca checar o nome do papel nas telas.
- Regras puras em `lib/dominio/`, sem importar Next.js ou banco.
- Migrações: `npm run db:gerar`, revisar o SQL, `npm run db:migrar`. Nunca editar migração já aplicada.
- Antes de entregar: `npm run typecheck`, `npm test`, `npm run build`.

## Trabalho e verificação

- Faça mudanças pequenas, com critérios observáveis.
- Acrescente testes de comportamento na implementação, sobretudo para histórico, tons, permissões e perda de edições. Não declare testes executados que não rodaram.
- Mantenha links relativos válidos, IDs consistentes e termos do glossário.
- Atualize docs/00-estado.md e docs/05-handoff.md ao concluir uma etapa.
- Registre mudanças importantes em uma ADR com status explícito. Não substitua decisões antigas sem rastrear a mudança.
- Ao encerrar, informe mudanças, verificações reais, pendências e próximo passo.

## Segurança e escopo

Não publique credenciais, dados pessoais de integrantes, documentos internos ou conteúdo musical protegido nos exemplos. O repositório está público na consulta de 2026-12-03; isso não define a visibilidade futura da aplicação nem dos dados.

Não adicione integrações, custos, convites a colaboradores, infraestrutura ou licenças de distribuição sem um pedido que cubra a ação. A publicação documental autorizada não autoriza iniciar o produto.
