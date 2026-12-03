# SPEC-0002 — tons por cantor

**Status:** rascunho. **Requisitos:** RF-03, RF-05. **Regras:** RN-02 a RN-07.

## Objetivo

Recuperar o tom adequado ao cantor para uma versão e permitir ajuste pontual ou mudança de preferência.

## Fluxo proposto

1. Selecionar pessoa e versão.
2. Consultar o principal ativo, quando existir, e eventuais alternativos.
3. No item do culto, aceitar a sugestão ou informar um tom diferente.
4. Para mudar a preferência habitual, usar ação explícita e separada.
5. Guardar o histórico da alteração de preferência.

## Critérios de aceite

- Ana e Bruno podem ter tons distintos para a mesma versão.
- Ana pode ter preferências distintas em duas versões da mesma composição.
- Há no máximo um principal ativo por pessoa/versão.
- Selecionar um alternativo no culto não o torna principal automaticamente.
- Sem preferência, o original aparece identificado como referência; na ausência de ambos, o tom fica “a definir”.
- Alterar a preferência principal preserva o valor anterior e não modifica cultos já registrados.
- Mudança do cantor no item não apaga um tom manual silenciosamente: o sistema oferece a nova sugestão e pede resolução explícita.
- Tom planejado e executado são campos distintos; executado pode permanecer não informado.

## Formato candidato

Tônica, acidente opcional e modo. A grafia digitada deve ser preservada. Validação não deve normalizar C# para Db automaticamente nem interpretar “6” como tom.

O suporte a modulação, tom indefinido, afinação alternativa e medley depende de Q-10. Não prometer transposição a partir deste cadastro.

## Concorrência e acesso

Alterações simultâneas do principal devem manter a unicidade; uma gravação sobre revisão antiga não pode sobrescrever a nova silenciosamente. Quem altera preferências depende de Q-01/Q-04.

## Exemplo sintético

Ana tem D principal e Eb alternativo. Culto A usa Eb. Culto B continua sugerindo D até a preferência ser alterada explicitamente.
