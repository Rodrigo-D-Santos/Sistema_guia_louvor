# ADR-0004 — multi-igreja e níveis de acesso

- **Data:** 2026-12-14.
- **Status:** **aceita em 2026-12-14** por Rodrigo, com o papel Leitor previsto mas sem prioridade.
- **Muda:** a orientação anterior "não modelar multiempresa por antecipação" (03-arquitetura, AGENTS.md).

## Contexto

Rodrigo terá uma igreja no início, mas quer poder vender o sistema "sem precisar mudar a arquitetura". Adicionar isolamento entre igrejas depois de ter dados reais é caro e arriscado (toda consulta precisa ser revista). Fazer desde o início custa pouco: uma coluna e políticas de acesso.

## Decisão proposta

1. **Banco único, schema único, `igreja_id` em toda tabela de domínio.**
2. **Filtro central obrigatório** na camada de dados (toda consulta recebe o contexto da igreja) e checagem de papel no servidor; **Row Level Security** no Postgres como reforço.
3. **Pessoa ≠ usuário**: um integrante pode existir sem conta (ex.: cantor convidado que só tem tons registrados); ao aceitar convite, a pessoa é ligada ao usuário.
4. **Papel por igreja** (`membros.papel`), e um usuário pode ser membro de várias igrejas.

### Papéis propostos

| Papel | Pode |
| --- | --- |
| **Administrador** | Tudo na igreja: convidar, definir papéis, configurações, etiquetas. |
| **Líder de louvor** | Criar e publicar cultos, montar repertório, montar escala, encerrar culto, editar qualquer música. |
| **Músico** | Ver tudo da equipe; cadastrar e tirar músicas (graus, BPM, estrutura); ajustar tom de itens; informar indisponibilidade. |
| **Cantor** | Ver tudo da equipe; ajustar o próprio tom e o tom dos itens que canta; editar letras; informar indisponibilidade. |
| **Leitor** | Só consulta (ex.: técnico de som, pastor). Previsto no modelo, **sem prioridade** de implementação. |

Toda alteração de tom, repertório e escala é registrada com autor e horário (RNF-08), o que permite deixar a edição de tom aberta (como Rodrigo sugeriu) sem perder controle.

Implementação: papéis e membros com Better Auth (plugin de organizações, se servir) ou tabela própria `membros`. As checagens usam **permissões** (`pode_editar_tom`, `pode_montar_escala`…) derivadas do papel, e não o nome do papel. Assim, ajustar um papel não exige reescrever políticas.

## Alternativas

- Um banco por igreja: isolamento físico, mas custo e operação multiplicados. Só se um cliente exigir.
- Sem multi-igreja agora: mais simples hoje, retrabalho grande na hora de vender.

## Pendências

Definir se o cantor pode mudar o tom de música que não canta; se cada igreja escolhe suas funções e etiquetas (proposta: sim).
