# LouvorApp — plano de validação

**Estado:** plano futuro. Nenhum cenário abaixo foi executado como teste de software nesta publicação.

## Validação do problema e da notação

Antes de código, revisar uma amostra autorizada das notas de Rodrigo. Observar como ele indica partes, repetições, pausas, mudanças de harmonia e pontos de entrada.

Critério: a representação escolhida preserva a informação usada para tocar sem exigir redigitar todas as músicas em outro padrão.

## Cenários de aceite do futuro núcleo

| ID | Cenário | Resultado esperado |
| --- | --- | --- |
| V-01 | Cadastrar duas versões da música fictícia A. | Busca identifica a composição e distingue as referências. |
| V-02 | Ana prefere D e Bruno prefere E na mesma versão. | Trocar o cantor apresenta a sugestão correta. |
| V-03 | Ana escolhe Eb em um culto. | D continua sendo sua preferência até mudança explícita. |
| V-04 | Alterar preferência principal para Eb. | Novo culto sugere Eb; culto anterior mantém seu registro. |
| V-05 | Colocar a mesma versão duas vezes na lista. | Itens podem ter notas e tons distintos. |
| V-06 | Encerrar culto e alterar música, pessoa e notas-base. | Histórico exibe a revisão preservada. |
| V-07 | Salvar notas com linhas, graus, acidentes e repetições. | Texto volta sem perda e sem interpretação harmônica indevida. |
| V-08 | Link externo indisponível. | Tom, sequência e notas locais continuam consultáveis. |
| V-09 | Duas edições sobre a mesma revisão. | Não há sobrescrita silenciosa; conflito é informado. |
| V-10 | Tentar editar sem autorização, se houver contas. | Servidor rejeita a ação e os dados permanecem intactos. |
| V-11 | Duplicar culto encerrado e editar a cópia. | O culto de origem permanece igual. |
| V-12 | Falhar durante encerramento. | Não há culto parcialmente congelado. |

## Consulta no culto

Após definir o dispositivo, testar navegação entre músicas, ampliação de texto, visualização do tom e manutenção da seleção. Observar o preparo de um culto sem copiar notas para outro documento.

Não há meta numérica acordada; registrar tempo, erros e fricções para decidir metas com base no uso.

## Internet e recuperação

A decisão de offline vem antes da arquitetura final. Simular perda de rede em leitura e edição, encerramento da página e retorno da conexão. Se o recorte for online, informar indisponibilidade sem alegar cache confiável. Se offline entrar, definir sincronização e conflitos e testar o ciclo completo.

Antes de dados reais, comprovar exportação/backup e restauração com uma amostra fictícia.

## Evidência de implementação

Ao implementar, registrar data, versão/commit, ambiente, cenários executados e resultado. Não marcar a etapa como validada apenas porque a documentação foi revisada.
