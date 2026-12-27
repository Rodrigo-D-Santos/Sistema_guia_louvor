# ADR-0009 — Sugestões de repertório e classificação automática

- **Status:** proposta (2026-12-27), implementada a pedido do Rodrigo; vira aceita com o ok dele no PR.

## Contexto

O líder precisa escolher 3 ou 4 músicas por culto. Rodrigo pediu 6 a 8 sugestões baseadas no histórico, com um pouco mais de peso para o tipo do culto, 1 ou 2 músicas novas, e uma área para procurar por ritmo e tema, inclusive fora do repertório. Pediu também que ninguém precise categorizar à mão.

## Decisão

1. **Classificação calculada na leitura, sem gravar no banco** (`lib/dominio/classificacao.ts`). Ordem de confiança: marcação da equipe; catálogo de louvores no código (`lib/dominio/curadoria.ts`); palavras do título e da letra (tema) e BPM (ritmo). Sem migração, e melhorar a regra vale para todo o repertório na hora.
2. **Nota explicável** (`lib/dominio/sugestoes.ts`): uso nos últimos 12 meses, descanso desde a última vez, tipo do culto e tema. Os motivos aparecem na tela. Cada culto conta uma vez por música.
3. **Tipo do culto** pela ocasião ou nome. Sem ocasião, pelo costume da igreja naquela semana do mês (2 ou mais registros e dois terços deles), com aviso na tela.
4. **Novas:** uma do repertório nunca tocada e uma do catálogo que a igreja não tem. Entre elas, as dos últimos 8 anos e as que estão em alta vêm antes (retorno do Rodrigo em 2026-12-27, quando um hino antigo apareceu como novidade). As antigas seguem disponíveis pelo tema, em “Ver outras opções” e em Explorar.
5. **Em alta:** playlist pública "Gospel Mais Tocadas" (Filtr Music Brasil) pela API da Deezer, que o app já usa. Se ela cair, só essa aba avisa; o resto continua.

## Alternativas descartadas

- IA generativa a cada pedido: custo, resposta variável e risco de inventar música.
- Gravar temas no banco: misturaria palpite do sistema com decisão da equipe.

## Limites

- O catálogo é mantido à mão no código; louvor recente demais só aparece em "Em alta".
- Em "Em alta", ritmo e tema só existem para as músicas que o catálogo ou o título permitem reconhecer.
