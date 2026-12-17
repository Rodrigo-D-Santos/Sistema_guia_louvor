# LouvorApp — requisitos ampliados (relato de 2026-12-14)

**Status:** necessidades relatadas por Rodrigo em 2026-12-14, organizadas pelo assistente. Os IDs continuam a numeração do [PRD](02-prd.md) (RF-01 a RF-10). Prioridades são **propostas** para aprovação.

Este é o relato mais recente e, onde divergir de documentos anteriores, **prevalece** (decisão de Rodrigo: "esse é o detalhamento mais fresco, com as minhas decisões e visão").

## 1. O processo de ponta a ponta

O sistema acompanha o ministério de louvor em quatro momentos:

```
ESCOLHER  ──►  TIRAR  ──►  PREPARAR O CULTO  ──►  TOCAR  ──►  LEMBRAR
músicas       em graus    repertório, tons,      modo palco   histórico,
(busca,       (ouvido,    escala, links,         (músicos,    estatísticas,
filtros,      Moisés,     letras                 cantores,    tons usados
sugestões)    cifra)                             VS)
```

## 2. Tirar a música

Como Rodrigo trabalha hoje: tenta tirar de ouvido escrevendo em **graus**; com menos tempo, ouve no **Moisés** acompanhando a cifra de lá e reescreve em graus; em cima da hora, usa a **cifra** pronta. Sempre acompanha a versão e o tom originais. Graus permitem tocar em qualquer tom porque registram a estrutura, não os acordes.

| ID | Requisito | Prioridade proposta |
| --- | --- | --- |
| RF-11 | Registrar o **estado** do arranjo: não tirada, em andamento, tirada, revisada. | Essencial |
| RF-12 | Registrar **como foi tirada** (ouvido, Moisés, cifra de referência) e **quem tirou**. Serve para saber o grau de confiança. | Complementar |
| RF-13 | Guardar **BPM**, compasso e tom original da versão de referência (opcionais). | Essencial |
| RF-14 | Guardar a **estrutura/mapa** da música (intro, verso, pré, refrão, ponte, final) na ordem tocada. | Complementar |
| RF-20 | **Cifra em graus com marcação leve**: texto livre continua possível; opcionalmente, graus marcados (ex.: `[1] [5] [6m] [4]`) podem ser exibidos também como acordes no tom do culto. | Essencial para o "tocar em qualquer tom"; formato a validar com amostra real (Q-05). |

> RF-20 muda uma regra anterior ("não converter graus automaticamente"). A conversão passa a ser **opcional, explícita e só sobre trechos marcados**; o texto original nunca é reescrito. Ver [ADR-0005](decisoes/ADR-0005-cifra-em-graus.md).

## 3. Tom por cantor (reforço do que já existia)

| ID | Requisito | Prioridade |
| --- | --- | --- |
| RF-03/05 | Já previstos: tom preferido por cantor e versão, tom planejado no culto. | Essencial |
| RF-15 | **Qualquer integrante** com permissão pode preencher ou ajustar o tom de um item do culto (organizador, músico ou o próprio cantor). Toda mudança registra quem e quando. | Essencial |
| RF-16 | Ao encerrar o culto, **alimentar o histórico de tons**: "Ana cantou X em Eb em 2026-12-20". Sugerir atualizar a preferência quando o mesmo tom se repetir. | Essencial |

## 4. Escolher músicas

| ID | Requisito | Prioridade |
| --- | --- | --- |
| RF-21 | **Links de YouTube e Spotify** por versão, com cadastro rápido: colar um link e o sistema completa título, artista e capa; ou botão "procurar no YouTube/Spotify" já com o nome da música. | Essencial |
| RF-22 | **Ouvir dentro do sistema** pelo player oficial incorporado (embed do YouTube/Spotify), sem baixar áudio. | Complementar |
| RF-23 | **Classificação**: estilo/andamento (worship, animada, lenta…), temas (cruz, Espírito Santo, restauração…), BPM. Etiquetas definidas por cada igreja. | Essencial |
| RF-24 | **Busca e filtros** por nome, artista, estilo, tema e tom, em três escopos: já tocadas na igreja, ainda não tocadas, todas. | Essencial |
| RF-25 | Ver rapidamente o **culto anterior** e os últimos cultos. | Essencial |
| RF-26 | **Sugestões**: mais tocadas na igreja, não tocadas há muito tempo, tiradas e prontas. "Em alta fora da igreja" fica para depois (depende de fonte externa ou de dados agregados entre igrejas). | Complementar |

## 5. Preparar o culto

| ID | Requisito | Prioridade |
| --- | --- | --- |
| RF-04/05/10 | Já previstos: lista ordenada, cantor e tom por item, duplicar culto. | Essencial |
| RF-27 | O culto tem **responsável** (quem está à frente do louvor naquele dia), que monta o repertório e **avisa a equipe**. | Essencial |
| RF-28 | O repertório pode ser publicado **antes das músicas estarem tiradas**; cada item mostra o estado (RF-11) e fica completo conforme alguém tira. | Essencial |
| RF-29 | **Atualização em tempo real** da visualização: se alguém muda tom ou ordem, os outros veem sem recarregar. Edição simultânea do mesmo texto **não** é requisito (evita a complexidade de um "Google Docs"). | Complementar |

## 6. Tocar e cantar (modo palco)

| ID | Requisito | Prioridade |
| --- | --- | --- |
| RF-07 | Já previsto: próximo/anterior, tom e notas do item. | Essencial |
| RF-30 | **Visão do músico**: graus (e acordes no tom, se RF-20), tom, BPM, mapa da música. | Essencial |
| RF-31 | **Visão do cantor**: letra com as partes, tom e quem canta. Letras são digitadas pela própria igreja e ficam privadas a ela. | Essencial |
| RF-32 | Modo palco **legível em celular, tablet e notebook** em tela dividida, com texto grande, tema escuro, troca de música por toque, teclado ou **pedal Bluetooth** (que funciona como teclado). | Essencial |
| RF-33 | Funcionar com **internet ruim**: o culto publicado fica guardado no aparelho para leitura (ver Q-02). | A decidir |

### Apoio ao VS (backing track)

Níveis possíveis, do mais simples ao mais complexo:

| Nível | O que é | Proposta |
| --- | --- | --- |
| 1. Complementar | Campos de **BPM, mapa da música, observações de VS** (ex.: "VS entra com click 4 tempos", "pad no tom") e a ordem do culto pronta para quem opera o VS. O operador usa o notebook com o software de VS de um lado e o LouvorApp do outro (tela dividida). | **Entrar no MVP.** Barato e útil. |
| 2. Organizar arquivos | Indicar qual arquivo/multitrack de VS corresponde a cada item e em que tom ele foi gerado. Sem guardar o áudio. | Depois do MVP. |
| 3. Sincronizar | Seguir a posição do VS (ex.: MIDI/OSC) para avançar a música ou a seção sozinho. | **Fora por enquanto.** Exige integração com software específico e testes no palco. |

## 7. Escala

| ID | Requisito | Prioridade |
| --- | --- | --- |
| RF-40 | Cadastrar integrantes com **funções** (vocal, violão, teclado, baixo, bateria, VS/som…). Uma pessoa pode ter várias. | Essencial para a escala |
| RF-41 | Integrante informa **indisponibilidade** por data ou período. | Essencial para a escala |
| RF-42 | Responsável monta a **escala mensal** (ou semanal), vendo quem está disponível para cada culto e função, com alerta de conflito e de pessoa escalada demais. | Essencial para a escala |
| RF-43 | Integrante vê **suas escalas** e confirma presença. | Complementar |
| RF-44 | A escala do culto alimenta o repertório: os cantores escalados aparecem como opção de cantor e trazem seus tons. | Essencial |

Sistemas de escala de mercado (ex.: Planning Center Services) servem de referência de fluxo; nenhuma integração com eles é proposta.

## 8. Lembrar (histórico e dados)

| ID | Requisito | Prioridade |
| --- | --- | --- |
| RF-08 | Já previsto: histórico de cultos preservado. | Essencial |
| RF-50 | Lista de **todas as músicas já tocadas**, com quantidade, última data e tons usados. | Essencial |
| RF-51 | Painel simples: mais tocadas por período, por estilo/tema, músicas tiradas vs. não tiradas. | Complementar |

## 9. Multi-igreja e acesso

| ID | Requisito | Prioridade |
| --- | --- | --- |
| RF-60 | Cada **igreja** é um espaço isolado: músicas, pessoas, cultos, escalas e letras de uma igreja nunca aparecem para outra. | Essencial (na arquitetura desde o início) |
| RF-61 | Uma pessoa pode participar de mais de uma igreja (ex.: músico convidado). | Complementar |
| RF-62 | **Níveis de acesso** por igreja (proposta em [ADR-0004](decisoes/ADR-0004-multi-igreja-e-acesso.md)). | Essencial |
| RF-63 | Convite por link ou e-mail para entrar na equipe. | Essencial |

No começo só existe a igreja do Rodrigo; cobrança, cadastro público de igrejas e painel de vendas ficam para quando houver decisão de vender.

## 10. Requisitos de qualidade novos

| ID | Tema | Critério proposto |
| --- | --- | --- |
| RNF-07 | Isolamento | Teste automatizado que tenta ler dados de outra igreja e falha. |
| RNF-08 | Rastreabilidade | Mudanças de tom, repertório e escala registram autor e horário. |
| RNF-09 | Custo | Rodar no plano gratuito enquanto for uma igreja; custo previsível ao vender. |
| RNF-10 | Direitos | Não hospedar áudio; letras e cifras digitadas pela igreja, privadas; players só por embed oficial. |

## 11. Riscos e cuidados

- **Letras e cifras** têm direito autoral. Uso interno de uma igreja é diferente de um produto vendido. Antes de vender, verificar licenciamento aplicável (ex.: licenças de letras para igrejas) com fonte oficial. Até lá: nada de catálogo compartilhado entre igrejas.
- **Spotify**: desde fevereiro de 2026 a Web API em modo de desenvolvimento ficou mais restrita (busca limitada a 10 resultados, endpoints removidos). Por isso a proposta é colar link/abrir busca, e usar API só como extra. Fonte: [guia de migração do Spotify](https://developer.spotify.com/documentation/web-api/tutorials/february-2026-migration-guide).
- **YouTube Data API**: `search.list` tem cota própria de 100 chamadas por dia no projeto. Dá para uma igreja, não para muitas sem pedir aumento. Fonte: [custo de cota do YouTube](https://developers.google.com/youtube/v3/determine_quota_cost).
- **Escopo**: o escopo total é grande. O risco maior é tentar entregar tudo de uma vez. O [roadmap](04-roadmap.md) fatia em entregas usáveis.
