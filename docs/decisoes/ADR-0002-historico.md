# ADR-0002 — preservar histórico de execução

- **Data:** 2026-12-03.
- **Status:** proposta; não adotada.
- **Autor da proposta:** assistente.
- **Decisor:** Rodrigo, com o colaborador.

## Contexto

Tons preferidos e anotações mudam, mas um culto anterior deve continuar mostrando o que foi registrado naquela ocasião.

## Proposta

Separar cadastros atuais dos dados selecionados para o evento. Ao publicar/encerrar, preservar revisão e snapshot suficientes para renderizar o culto sem depender dos valores atuais do repertório. Encerramento deve ser atômico.

Detalhe a validar: revisão imutável a cada publicação e congelamento histórico no encerramento, com correções explicitamente versionadas.

## Alternativas

- Referências apenas aos cadastros atuais: simples, mas reescreve o passado.
- Revisões em todos os cadastros: rastreável, com maior custo de consulta e implementação.
- Snapshot do culto mais histórico de preferências/notas relevantes: proposta de equilíbrio.
- Registro completo de eventos de domínio: possível, mas não há necessidade identificada para começar assim.

## Consequências se adotada

Alguma duplicação de dados textuais é intencional. Correções precisam de nova revisão. Não confundir preservação de informação com armazenamento indiscriminado de dados pessoais ou conteúdo de terceiros.

## Critérios de validação

Encerrar um culto; alterar nome, tom principal e anotação-base; confirmar que o histórico permanece igual. Simular falha no encerramento e verificar ausência de estado parcial.

## Pendências

Q-08, política de correção e retenção; escopo de dados no snapshot. Ver [SPEC-0003](../specs/SPEC-0003-cultos-e-historico.md).
