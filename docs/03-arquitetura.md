# LouvorApp — arquitetura candidata

**Status:** proposta, sem stack escolhida e sem prova técnica.

> **Atualização 2026-12-14:** com os requisitos ampliados (contas, multi-igreja, tempo real, escala), a proposta concreta passou para [arquitetura proposta](13-arquitetura-proposta.md) e [ADR-0003](decisoes/ADR-0003-stack.md). A frase "não modelar isolamento multiempresa por antecipação", abaixo, é revista pela [ADR-0004](decisoes/ADR-0004-multi-igreja-e-acesso.md). Este documento fica como registro do raciocínio inicial.

## Restrições conhecidas

Consulta rápida durante o louvor, anotações reutilizáveis, histórico consistente e possibilidade de uso por equipe. O funcionamento sem internet é uma questão aberta e pode mudar o desenho.

## Caminhos considerados

| Caminho | Benefício | Limite ou custo | Avaliação |
| --- | --- | --- | --- |
| Evoluir Docs/planilha com links e cadastro de tons | Menor esforço para experimentar organização. | Histórico e navegação exigem disciplina; pode manter cópias manuais. | Alternativa de piloto, não escolhida. |
| Aplicação web modular com armazenamento relacional | Organiza relações entre cantor, versão e culto e permite acesso em vários dispositivos. | Exige autenticação se compartilhada, operação e estratégia de conectividade. | Proposta do assistente para avaliar primeiro. |
| Aplicação com dados locais e sincronização | Pode favorecer uso durante falhas de conexão. | Traz conflitos, cache, instalação e sincronização para o início. | Avaliar se offline for obrigatório. |

Não há escolha formal do responsável. Uma web instalável pode combinar opções, mas não implica sincronização ou offline automáticos.

## Responsabilidades sugeridas

| Parte | Responsabilidade |
| --- | --- |
| Interface | Biblioteca, preparação de culto e consulta de execução. |
| Camada de aplicação | Casos de uso, autorização, validação de tons e encerramento. |
| Persistência | Cadastros, relações, revisões e snapshots históricos. |
| Adaptadores externos futuros | Abrir links; importações ou integrações somente após pesquisa e spec. |

Preferir um único produto modular no começo. Não há justificativa identificada para microsserviços.

## Fluxo principal proposto

Ao preparar um item, a aplicação consulta a versão e a preferência do cantor. O organizador confirma ou altera o tom do evento e escolhe as notas. Publicar disponibiliza a lista para consulta; encerrar congela uma representação da execução registrada.

Um link externo é apenas referência no recorte inicial; não deve ser necessário para renderizar o tom e as anotações locais.

## Persistência

O [modelo conceitual](07-modelo-de-dados.md) propõe relações entre repertório, pessoas e itens de culto. Revisions/snapshots evitam que mudanças futuras alterem o passado. Não há DDL, ORM, API ou endpoint aprovado.

Encerramento e gravação dos snapshots devem ser atômicos na implementação. Datas de eventos precisam de fuso explícito; culto pode começar com data sem horário, conforme definição funcional.

## Acesso e operação

Se a escolha for uso por equipe, incluir identidade individual e autorização verificável. Número de igrejas, administração e permissões permanecem abertos. Não modelar isolamento multiempresa por antecipação.

Antes do piloto com dados reais: definir backups e recuperação, registro mínimo de alterações, prevenção de perda de edição e exportação. Frequência, retenção e ferramentas dependem da stack.

## Decisões necessárias antes do código

1. Offline e dispositivos.
2. Uso individual ou compartilhado e visibilidade das notas.
3. Stack, autenticação, banco e hospedagem.
4. Estratégia de histórico e concorrência.
5. Recorte final da primeira entrega.

## Validação técnica futura

Testar a escrita real no dispositivo de uso, encerrar culto e editar cadastros, simular perda de rede e duas edições concorrentes. Documentar resultados antes de alegar suporte.

ADRs: [caminho arquitetural](decisoes/ADR-0001-arquitetura.md) e [histórico](decisoes/ADR-0002-historico.md), ambas propostas.
