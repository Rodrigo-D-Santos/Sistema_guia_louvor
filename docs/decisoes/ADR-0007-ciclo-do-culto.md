# ADR-0007 — Ciclo do culto: responsável, duplicar, encerrar e avisar

**Status** — implementada em 2026-12-17 a pedido de Rodrigo ("avançar até ficar funcional", cobrindo RF-10, RF-14, RF-16, RF-22, RF-23, RF-24, RF-27, RF-30 a RF-32 e RNF-08 dos [requisitos de 2026-12](../12-requisitos-2026-12.md)). Migração `0014_ciclo_do_culto`, só aditiva.

## Contexto

O app já montava o repertório, escalava a equipe e abria o palco, mas o culto não tinha começo nem fim. Faltavam: quem está à frente, reaproveitar um culto, separar o tom **planejado** do **tocado** e transformar o culto passado em histórico confiável (regra antiga do domínio: "culto encerrado nunca é reescrito").

## Decisões

1. **Responsável (RF-27):** `cultos.responsavel_id` aponta para `pessoas` com chave composta `(igreja_id, id)`, igual aos outros vínculos, então não aponta para pessoa de outra igreja. Quem cria o culto vira o responsável por padrão; o líder troca no modo Editar.
2. **Duplicar (RF-10):** copia a ordem, as músicas, os tons e quem canta. Não copia escala, responsável nem observações, porque mudam de um culto para outro. Se a origem é um culto importado que só tem "cifras do documento", elas viram a ordem.
3. **Encerrar (RF-16):** o líder confere o tom em que cada música **foi tocada** (`culto_itens.tom_executado`) e encerra. A partir daí, a camada de dados recusa qualquer mudança no culto (`CultoEncerrado`). O histórico de tons de cada pessoa passa a usar `coalesce(tom_executado, tom)`.
   - O tom habitual **nunca** muda sozinho (SPEC-0002). Depois de encerrar, o app **sugere** tornar habitual quando a pessoa não tem habitual ou repetiu um tom diferente do habitual. Um toque aceita.
   - Só o administrador pode reabrir um culto encerrado por engano.
4. **Avisar a equipe (RF-27):** o app monta o texto (músicas com tom, quem canta, o que falta tirar, escala e link) e abre o compartilhar do celular ou o WhatsApp. **O app não envia nada sozinho**: sem custo, sem telefone guardado e sem mensagem automática. Notificação push ou e-mail ficam para quando houver domínio e provedor.
5. **Rastreabilidade (RNF-08):** `culto_itens.alterado_em/alterado_por` registra quem mexeu por último no tom ou no cantor.
6. **Música pronta para tocar:**
   - `musicas.temas` (lista de etiquetas da própria igreja, RF-23), `mapa` (RF-14) e `notas_vs` (VS nível 1). Clima, Spotify e link da letra, que já existiam no banco mas não tinham tela, passam a ser editáveis.
   - Lista de músicas filtra por tema, clima e "já tocadas / nunca tocadas" (RF-24), e a busca também procura nos temas.
   - "Ouvir aqui" usa **só o player oficial** (YouTube sem cookies, Spotify, Deezer) a partir do link salvo (RF-22, RNF-10). Nenhum áudio passa pelo nosso servidor.
   - Palco: cada pessoa escolhe **Letra, Graus, Acordes ou Cifra** (RF-30/31), e a escolha fica guardada no aparelho. Os acordes são os graus convertidos no tom do culto, só na exibição (ADR-0005). O palco mostra BPM, compasso, mapa e notas de VS, e aceita **pedal Bluetooth** (setas e Page Up/Down, RF-32).

## Consequências

- Migração só acrescenta colunas opcionais e uma lista com padrão vazio. Nada existente é alterado.
- Cultos antigos importados continuam sem `tom_executado`; o histórico usa o tom planejado neles, como antes.
- Testes: `tests/ciclo-culto.test.ts` (isolamento entre igrejas, papéis, congelamento e histórico) e `tests/ciclo-culto-dominio.test.ts` (texto do aviso, sugestão de habitual, temas, players).
