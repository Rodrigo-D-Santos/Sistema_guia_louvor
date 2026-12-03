# SPEC-0004 — anotações e consulta de execução

**Status:** rascunho. **Requisitos:** RF-06, RF-07. **Regras:** RN-08, RN-10, RN-11, RN-15.

## Objetivo

Preservar a escrita enxuta em graus e consultá-la ao tocar sem copiar músicas para outro documento de cada culto.

## Editor inicial candidato

Texto simples ou Markdown restrito, com seções livres como introdução, verso, refrão e ponte. O formato final depende da amostra real de Rodrigo.

Não exigir gramática harmônica, número de compasso, alinhamento com letra ou cadastro acorde por acorde. O texto é uma anotação, não uma estrutura automaticamente transponível.

## Reutilização

Selecionar a anotação de uma versão para o item do culto. Adaptar para aquela ocasião sem sobrescrever a base; promover a adaptação à base é uma ação distinta. Preservar revisão ou cópia do texto escolhido.

Se houver notas pessoais e comuns, a seleção deve respeitar permissões ainda a definir. Não expor automaticamente notas pessoais à equipe.

## Critérios de aceite

- Salvar e reabrir texto preserva linhas, espaços úteis, seções e símbolos.
- Uma indicação de repetição pode ser registrada sem duplicar toda a passagem.
- Alterar o tom do item não modifica o texto dos graus automaticamente.
- Atualizar nota-base não reescreve uma seleção já publicada/encerrada.
- Adaptação para um culto não altera outros cultos ou notas-base.
- Durante a consulta, mostrar item selecionado, tom planejado e notas correspondentes.
- Permitir próximo/anterior e seleção direta sem abrir novamente o repertório.
- Uma versão repetida na lista deve ser distinguível por posição/contexto.
- Ampliar texto e usar controles por teclado/toque conforme o dispositivo escolhido.
- Texto salvo deve ser renderizado sem executar HTML ou scripts fornecidos no conteúdo.

## Não escopo inicial proposto

Parser de graus, transposição, cifras acima de letras, rolagem automática, PDF de palco, pedal MIDI, editor de partitura e importação automática do Docs.

## Riscos de uso

Anotações curtas podem ser suficientes ao autor e ambíguas para outro músico. Validar legibilidade com usuários reais antes de impor um padrão de equipe. Comportamento sem rede depende de Q-02.

[Exemplo sintético](../../examples/anotacao-em-graus.md).
