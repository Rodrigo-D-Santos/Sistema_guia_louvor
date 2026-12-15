# ADR-0005 — cifra em graus com marcação leve

- **Data:** 2026-12-14.
- **Status:** implementada em 2026-12-15 com ajuste: sem colchetes. A amostra real (593 linhas, 585 no padrão `| 1 - 5/3 | 6 - 4 |`) mostrou que a escrita já é regular o bastante para ser lida sem marcação extra.
- **Muda em parte:** a regra "não converter graus automaticamente" (AGENTS.md, SPEC-0004).

## Contexto

Rodrigo tira as músicas em graus justamente para tocar em qualquer tom. Se o sistema guarda graus e sabe o tom planejado do culto, pode mostrar os acordes correspondentes para quem não lê graus, ou para conferência rápida. Ao mesmo tempo, a escrita dele é enxuta e livre; um editor rígido atrapalharia.

## Decisão proposta

- O texto da anotação continua **livre** e é guardado exatamente como escrito.
- Dentro do texto, graus **marcados** (por exemplo entre colchetes: `[1] [5/7] [6m] [4]`, sintaxe inspirada no formato ChordPro) são reconhecidos.
- Na exibição, o músico escolhe: **graus**, **acordes no tom do culto** ou **ambos**. A conversão é feita só na tela, nunca reescreve o texto.
- Trechos não marcados aparecem como estão, sem interpretação.
- A conversão é uma função pura em `lib/dominio/graus`, com testes para maiores, menores, inversões, empréstimos (`b7`, `b6`), e grafia sustenido/bemol coerente com o tom.

## Alternativas

- Só texto livre: preserva tudo, mas perde o principal ganho de escrever em graus dentro de um sistema.
- Editor estruturado acorde por acorde: rígido demais para o processo atual.

## Pendências

Ver duas ou três anotações reais (Q-05) para ajustar a sintaxe, decidir como marcar repetições e modulações, e se letras e graus ficam na mesma anotação ou separadas.

## Implementação (2026-12-15)

- `lib/dominio/graus.ts` lê só linhas que começam com `|`; o resto aparece como está. Nada é gravado: a conversão é só de exibição.
- Grau sem sufixo segue a escala maior (2, 3, 6 menores; 7 diminuto). Com acidente (`b7`, `b6`, `#4`) é maior. `M`, `m`, `º`/`dim`, `M7` e `7` mudam a qualidade; `alt`/`dom` ficam como escritos.
- Baixo: `/3` (ou `/♭3`) é a terça do próprio acorde (`5/3` em C = G/B; `4m/♭3` = Fm/Ab); os outros números são graus do tom (`4/5` = F/G, `4/1` = F/C). Confirmado por Rodrigo em 2026-12-15: o padrão é o baixo relativo ao acorde (`5/3` = terça do 5). Algumas músicas usam o baixo como grau do tom (`4/5`, `4/1`); são padrões diferentes que ele pretende unificar depois.
- `(2x)` e números soltos entre parênteses não são acordes; `(n)` colado ao grau (`6(1)`) é mantido como anotação. Rodrigo explicou (2026-12-15): `(n)` é a **duração em tempos** do acorde dentro do compasso. Cada barra `| ... |` é um compasso (em geral 4 tempos); dois acordes no mesmo compasso são separados por `-`. Ex.: `| 6(3) - 5(1) |`. Hoje é mostrado como escrito; usar para ritmo fica para quando a escrita for refinada.
- Prioridade definida por Rodrigo: a escrita será refinada depois; agora o foco são as funcionalidades (cultos, repertório, letras/cifras de acesso rápido, histórico).
- Testes em `tests/graus.test.ts`; verificação sobre todas as linhas reais sem perda de texto.
