# SPEC-0003 — cultos e histórico

**Status:** rascunho. **Requisitos:** RF-04, RF-08, RF-10. **Regras:** RN-09 a RN-15.

## Objetivo

Montar uma lista ordenada por ocasião e preservar o que foi combinado e registrado.

## Fluxo proposto

1. Criar culto com nome e data.
2. Adicionar itens, cada um com versão, cantor opcional, tom e notas selecionadas.
3. Reordenar, remover ou repetir itens no rascunho.
4. Publicar uma revisão para consulta.
5. Registrar o executado, quando conhecido, e encerrar.
6. Consultar ou duplicar o culto anterior.

## Critérios de aceite

- Nome e data identificam o evento; horário só é exigido se for decidido no escopo.
- A ordem é persistida e recuperada após recarregar.
- Uma mesma versão pode aparecer em itens separados com tons e notas diferentes.
- Tom ou cantor ausente aparece como pendência, sem inferência.
- Publicação exibe as pendências; se elas bloqueiam publicar é decisão de Q-08.
- Editar cadastro após publicação não altera a lista silenciosamente.
- Encerrar grava estado e snapshot de forma atômica.
- Após encerramento, trocar o título de uma versão, arquivar uma pessoa ou alterar notas-base não muda a representação histórica.
- Duplicação cria novo rascunho independente e preserva referência ao culto de origem.
- Correção de histórico exige revisão explícita com autor/data/motivo; nunca substitui sem rastreio.

## Informação histórica mínima proposta

Ordem, nome/data do culto, referência da versão, cantor registrado, tom planejado, executado se informado e texto/revisão das notas selecionadas. Não é necessário copiar letras, áudio ou conteúdo de sites.

## Falhas

Gravação interrompida não pode resultar em “encerrado” com itens parcialmente congelados. Edição simultânea deve detectar conflito. A versão publicada permanece consultável quando uma edição em rascunho falha.

## Questões abertas

Q-01/Q-04 definem acesso; Q-02 define consulta offline; Q-08 define quem publica, encerra e corrige e o tratamento de pendências.
