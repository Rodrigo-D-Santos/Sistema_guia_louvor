# ADR-0005 — cifra em graus com marcação leve

- **Data:** 2026-12-14.
- **Status:** proposta; depende da amostra real de anotações (Q-05).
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
