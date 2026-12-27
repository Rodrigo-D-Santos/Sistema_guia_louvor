# ADR-0008: lembretes no celular (líder e escala)

**Status:** implementada em 2026-12-27 a pedido de Rodrigo; aguarda revisão, migração 0015 em produção e o segredo `AVISOS_CHAVES`.

## Contexto

Rodrigo quer que, depois de montada a escala, quem lidera cada culto seja lembrado no celular de escolher as músicas, a partir de 2 ou 3 semanas antes. Ele deixou o processo em aberto.

## Processo

1. Em **Escalas**, quem monta abre os domingos do mês de uma vez, com a ocasião de cada um.
2. Em cada culto, escala quem canta e quem toca. O **Líder do time** é quem recebe o lembrete.
3. A tarefa diária (9h de Brasília) lembra o líder a 21, 14, 7, 3 e 1 dia do culto, uma vez por etapa, enquanto houver menos de 3 músicas. O aviso abre a tela de escolher.
4. A escala do mês mostra quem ainda não escolheu. Para quem não tem o app, há a mensagem pronta de WhatsApp.

**Aviso de escala** (pedido de Rodrigo na mesma data): todo mundo que está na escala e não recusou é avisado a 7 dias e na véspera, com o dia, a função e, se já houver, o convite para conferir as músicas. O aviso abre o culto, onde ficam "Confirmo" e "Não posso". Ao ligar os avisos, a pessoa recebe na hora a próxima escala dela.

## Decisões

- **Canal: Web Push.** Sem custo, sem guardar telefone e sem provedor. O WhatsApp automático exige a API paga da Meta com modelos aprovados; o e-mail exige domínio. No iPhone, o push só funciona com o app na Tela de Início (iOS 16.4 ou mais novo).
- **Quem lidera:** os escalados como "Ministro" que não recusaram; sem nenhum, `cultos.responsavel_id`. É calculado, não copiado, para escala e responsável nunca se contradizerem. A regra está em `lideresDoCulto` e, em SQL, em `lembretes_candidatos`.
- **O líder escolhe as músicas do culto dele** mesmo com papel de músico ou cantor (`podeMontarRepertorio`), inclusive música nova do catálogo. Escala, responsável, arquivar e encerrar continuam com `montar_culto`.
- **Sem repetição:** `lembretes` tem chave única por culto, pessoa, tipo e etapa, gravada antes do envio e desfeita se nenhum aparelho recebeu.
- **Um aviso por culto:** o líder que ainda deve as músicas recebe só esse lembrete; o de escala volta quando ele escolhe.
- **Isolamento:** a tarefa não tem usuário logado. Duas funções `SECURITY DEFINER` devolvem só os candidatos, e o resto roda no contexto de cada pessoa, com RLS. `aparelhos` pertence à conta, e cada uma só vê os seus.
- **Endereço de entrega:** o servidor só envia para os serviços de push do Google, da Apple, da Mozilla e da Microsoft.
- **Chaves:** um segredo só, `AVISOS_CHAVES`, criado por `npm run avisos:chaves` sem aparecer na tela. Sem ele, o app funciona e o botão de ligar não aparece.

## Consequências

- Só recebe no celular quem tem conta e tocou em **Ligar avisos**.
- Trocar as chaves desliga os avisos de todos, que precisariam ligar de novo.
- As etapas e o mínimo de 3 músicas são constantes em `lib/dominio/lembrete.ts`, iguais para todas as igrejas.
