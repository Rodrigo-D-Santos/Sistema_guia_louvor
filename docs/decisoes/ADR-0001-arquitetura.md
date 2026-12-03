# ADR-0001 — caminho arquitetural

- **Data:** 2026-12-03.
- **Status:** proposta; não adotada.
- **Autor da proposta:** assistente.
- **Decisor:** Rodrigo, com o colaborador.

## Contexto

O produto relaciona repertório, pessoas, preferências e eventos e precisa ser prático durante o louvor. O acesso da equipe e a necessidade offline ainda não foram decididos.

## Proposta

Avaliar primeiro uma aplicação web modular com armazenamento relacional, mantendo integrações opcionais fora do núcleo. Definir stack e hospedagem depois de resolver acesso e conectividade.

## Alternativas

1. Docs/planilha organizados: menor esforço para validar, mas mantém limitações na consulta e histórico.
2. Web modular: favorece cadastro central e relações; exige operação e estratégia de conectividade.
3. Dados locais com sincronização: favorece uso sem rede, com maior complexidade de conflitos.

## Consequências se adotada

Um núcleo único concentra invariantes, autorização e persistência. Não criar microsserviços por antecipação. Offline obrigatório pode exigir rever a proposta antes de implementar.

## Condição para decidir

Responder Q-01/Q-02/Q-03, aprovar o PRD e escolher stack com critérios de custo, manutenção e capacidade dos responsáveis.

## Referência

[Arquitetura](../03-arquitetura.md). Não há benchmark, prova de conceito ou avaliação de custos nesta etapa.
