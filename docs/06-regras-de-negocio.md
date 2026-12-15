# LouvorApp — regras de negócio propostas

**Status:** rascunho. O objetivo é explicitar regras para discussão, não atribuir decisões não tomadas ao responsável.

| ID | Regra proposta | Motivação |
| --- | --- | --- |
| RN-01 | Uma composição pode ter várias versões/arranjos, identificados por referência e descrição. | Evitar confundir interpretações diferentes. |
| RN-02 | Tom original pertence à versão de referência e pode ser desconhecido. | Não inventar metadados. |
| RN-03 | Preferência de tom pertence ao cantor e à versão. | Cada pessoa pode cantar de modo diferente. |
| RN-04 | Tom do item de culto é uma escolha independente da preferência. | Ajuste pontual não deve mudar o cadastro habitual. |
| RN-05 | Alterar preferência exige ação explícita e preserva registro do valor anterior. | Permitir evolução vocal e revisão de decisões. |
| RN-06 | Pode haver tons alternativos; um único principal ativo por cantor/versão. | Recuperar sugestão sem ambiguidade. |
| RN-07 | Nenhum tom é inferido automaticamente se não houver informação. | Ausência deve aparecer como “a definir”. |
| RN-08 | Notas são reutilizáveis e admitem variações pessoais ou para um culto. | Preservar liberdade de execução. |
| RN-09 | A mesma versão pode aparecer mais de uma vez no culto, em itens independentes. | Reprises e momentos diferentes. |
| RN-10 | Alterar cadastros não modifica silenciosamente um culto publicado ou encerrado. | Manter o combinado e o histórico. |
| RN-11 | Culto encerrado conserva ordem, nomes de referência, cantor registrado, tons e notas selecionadas. | Não depender do cadastro atual para reconstruir o passado. |
| RN-12 | Duplicar culto cria rascunho independente com indicação da origem. | Reutilizar sem alterar o evento anterior. |
| RN-13 | Arquivar cadastro o retira da seleção usual, mas mantém referências históricas. | Evitar exclusões que quebrem o histórico. |
| RN-14 | Links são opcionais e não bloqueiam consulta das informações locais. | Reduzir dependência externa. |
| RN-15 | Não atualizar notas de um culto publicado por mera edição da anotação-base. | Evitar surpresas durante o uso. |

## Tons: significados diferentes

- **Original:** tom informado para a versão de referência.
- **Preferido:** tom habitual de um cantor naquela versão.
- **Planejado:** tom definido para o item do culto.
- **Executado:** tom efetivamente usado, quando confirmado depois.

Um tom planejado não deve ser tratado como executado sem confirmação. O histórico pode conter “executado não informado”.

Sugestão inicial de formato: nota tônica com acidente opcional e modo maior/menor separado. Preservar a grafia escolhida, como C# ou Db; não declarar equivalências ou converter graus por suposição. Modulações e medleys precisam de definição específica se entrarem no primeiro escopo.

## Preferência e histórico

Ao escolher um cantor, sugerir seu tom principal para a versão. Sem preferência, apresentar o original como referência claramente identificada; se também faltar, mostrar “a definir”.

Exemplo fictício: Ana prefere D, Bruno prefere E. No culto A, Ana canta em Eb. Isso não altera D automaticamente. Se Ana decidir adotar Eb, uma ação separada muda a preferência para os próximos cultos.

## Estados do culto — proposta

- **Rascunho:** edição livre dentro das permissões acordadas.
- **Publicado:** lista disponível para consulta; atualização explícita com nova revisão.
- **Encerrado:** histórico preservado. Correções precisam de registro de autor, data e motivo.

A política de republicação, encerramento e correção depende da aprovação de Q-08. Não há edição colaborativa em tempo real prevista por padrão.

## Notas e autoria

A existência de notas pessoais, notas comuns e adaptações por culto é uma proposta de modelagem. Quem pode ver e editar cada tipo depende de Q-03 e Q-04. Uma cópia local para um evento não deve sobrescrever o original sem uma ação explícita.

## Exclusão e autorização

Arquivamento é a proposta para conteúdo referenciado. Exclusão definitiva, retenção e contas desativadas precisam de política antes de tratar dados reais. Papéis técnicos permanecem abertos; nenhuma spec autoriza acesso público às informações da equipe.
