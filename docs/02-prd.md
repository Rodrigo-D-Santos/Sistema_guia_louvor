# LouvorApp — PRD

**Status:** rascunho para revisão. As prioridades abaixo são propostas, não aprovação de implementação.

## Objetivo da primeira entrega

Preparar e consultar o repertório de um culto a partir de cadastros reutilizáveis, com tom por cantor e anotações de execução. Contexto: [visão](01-visao.md).

## Usuários candidatos

| Papel funcional | Necessidade | Decisão pendente |
| --- | --- | --- |
| Organizador | Cadastrar repertório e preparar cultos. | Quem pode exercer a função. |
| Cantor | Consultar ou sugerir o próprio tom. | Se terá conta e permissão de edição. |
| Instrumentista | Ler graus, notas e sequência. | Material pessoal ou compartilhado. |

São funções observadas no processo, não perfis técnicos de acesso já aprovados.

## Requisitos funcionais

| ID | Requisito | Prioridade proposta | Aceite observável |
| --- | --- | --- | --- |
| RF-01 | Cadastrar e buscar músicas. | Essencial | Recuperar uma música por nome sem depender de links externos. |
| RF-02 | Identificar versões/arranjos e referências. | Essencial | Distinguir duas referências da mesma composição; URL opcional. |
| RF-03 | Cadastrar cantores e preferências de tom por versão. | Essencial | Recuperar a preferência da pessoa sem alterar a de outra. |
| RF-04 | Montar culto com lista ordenada. | Essencial | Incluir, remover, repetir e reordenar itens. |
| RF-05 | Definir cantor e tom de cada item. | Essencial | Usar sugestão cadastrada ou informar outro tom. |
| RF-06 | Criar e reutilizar anotações em texto. | Essencial | Preservar linhas, seções e graus escritos manualmente. |
| RF-07 | Consultar sequência em modo de execução. | Essencial | Abrir próximo/anterior e ver tom e notas do item selecionado. |
| RF-08 | Preservar histórico de cultos e tons. | Essencial | Mudanças no cadastro não alteram cultos encerrados. |
| RF-09 | Guardar links externos opcionais. | Complementar | Abrir referência sem impedir consulta interna quando indisponível. |
| RF-10 | Duplicar uma lista anterior. | Complementar | Criar rascunho independente mantendo o culto de origem. |

## Qualidades e restrições

| ID | Tema | Critério proposto |
| --- | --- | --- |
| RNF-01 | Legibilidade | Validar em celular e no dispositivo efetivo usado no culto; permitir ampliar texto. |
| RNF-02 | Navegação | Trocar de música sem reabrir a biblioteca e sem perder a posição da lista. |
| RNF-03 | Integridade | Não perder uma versão salva nem sobrescrever edição concorrente silenciosamente. |
| RNF-04 | Segurança | Se houver equipe, autorizar leituras e alterações no servidor e delimitar material pessoal. |
| RNF-05 | Portabilidade | Prever exportação de dados e notas em formato legível; formato e fase a decidir. |
| RNF-06 | Conectividade | Decidir requisito offline antes de fechar a arquitetura; não declarar suporte sem validação. |

Não há limites numéricos de desempenho ou orçamento acordados. Devem ser medidos no piloto, sem números arbitrários tratados como compromisso.

## Fora do recorte inicial proposto

Escalas automáticas; letras/cifras de catálogo externo; transposição automática; inferência de tom por áudio; importação automática do Google Docs; embeds de serviços; notificações; edição colaborativa em tempo real; integração de áudio com Moisés; múltiplas igrejas.

Essas ideias permanecem no [roadmap](04-roadmap.md); nenhuma foi descartada definitivamente.

## Validação

Usar músicas fictícias ou material autorizado, dois cantores com tons distintos e dois cultos. Avaliar preparação, troca de música e recuperação do histórico. Detalhes em [plano de validação](10-plano-de-validacao.md).

## Dependências e riscos

- Definir identidade, compartilhamento e necessidade offline.
- Conhecer uma amostra real da escrita em graus antes de impor formato.
- Separar tom planejado de tom executado.
- Verificar direitos e condições dos provedores antes de armazenar conteúdo externo.
- Evitar complexidade de integrações antes de comprovar o fluxo principal.
