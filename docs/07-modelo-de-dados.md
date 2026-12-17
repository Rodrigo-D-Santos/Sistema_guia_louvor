# LouvorApp — modelo conceitual

**Status:** proposta sem schema físico, migrações ou contrato de API.

## Glossário e entidades

| Entidade | Significado | Campos conceituais |
| --- | --- | --- |
| Música | Composição identificada no repertório. | ID, título, observações, estado ativo/arquivado. |
| Versão/arranjo | Referência musical ou adaptação local de uma composição. | ID, música, rótulo, intérprete/referência, tom original opcional, observações. |
| Referência externa | Link opcional associado à versão. | ID, versão, serviço/rótulo, URL. |
| Pessoa | Integrante/cantor cadastrado. | ID, nome de exibição, estado ativo. |
| Preferência de tom | Relação entre pessoa e versão. | ID, pessoa, versão, tom, principal/alternativo, vigência. |
| Alteração de preferência | Registro de mudança explícita. | ID, preferência, valor anterior/novo, autor, data e motivo opcional. |
| Anotação | Texto de execução ligado a uma versão. | ID, versão, título, autor, visibilidade a definir, revisões. |
| Revisão de anotação | Conteúdo preservado de uma nota. | ID, anotação, texto, autor, data. |
| Culto | Ocasião para a qual se prepara uma sequência. | ID, nome, data, horário/fuso se usados, estado, revisão. |
| Item de culto | Uma ocorrência ordenada de uma versão. | ID, culto, posição, versão, cantor opcional, tom planejado, tom executado opcional, revisão de notas/adaptação. |
| Snapshot do culto | Representação histórica de uma revisão. | Culto/revisão, ordem e dados selecionados dos itens, notas e referências. |

Pessoa não é necessariamente uma conta de login. Essa separação permite cadastrar cantores que só terão informações musicais registradas; o vínculo com identidade depende da decisão de acesso.

## Cardinalidades

- Uma música possui uma ou várias versões; uma versão pertence a uma música.
- Uma versão possui zero ou várias referências e anotações.
- Pessoas e versões se relacionam por preferências de tom.
- Um culto possui itens ordenados; cada item seleciona uma versão.
- Uma versão pode ocorrer em muitos cultos e repetidamente no mesmo culto.
- A seleção de notas deve referenciar uma revisão ou cópia explícita, não depender apenas do texto atual.

## Invariantes candidatas

1. IDs são estáveis; nomes de música ou pessoa não são chaves.
2. Títulos iguais são permitidos; busca deve mostrar referências para distinguir.
3. No máximo uma preferência principal ativa por pessoa/versão.
4. Item pertence a um único culto.
5. A ordem deve ser determinística; reordenação precisa ocorrer de forma consistente.
6. Cadastrar ou editar preferência nunca altera automaticamente um item já confirmado.
7. Histórico encerrado pode ser renderizado sem ler o cadastro atual.
8. Arquivamento não rompe vínculos existentes.

## O que não modelar ainda

Escalas, cobranças, assinaturas, catálogo licenciado, arquivos de áudio, análise harmônica, várias igrejas, notificações e permissões detalhadas. Se esses itens entrarem, revisar o modelo antes da implementação.

## Decisões pendentes

- Campo harmônico, modo, modulação e medley na primeira entrega.
- Anotação pessoal versus compartilhada e múltiplas notas por item.
- Unidade de histórico: revisões completas ou eventos mais snapshots.
- Autorizações e identificação de quem fez alterações.
- Fusos, calendário, encerramento e retenção.

[Regras](06-regras-de-negocio.md) · [Questões](08-questoes-abertas.md)
