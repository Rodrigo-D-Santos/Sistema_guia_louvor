# LouvorApp — roadmap proposto

## Atualização 2026-12-14: entregas propostas

Fatiamento do escopo ampliado ([requisitos](12-requisitos-2026-12.md)) em entregas que já servem no culto. Sem datas: depende do tempo disponível do Rodrigo.

| Entrega | Conteúdo | Resultado no dia a dia |
| --- | --- | --- |
| **0. Fundação** ✅ publicada, login Google verificado (2026-12-15) | Esqueleto Next.js + vinext na Cloudflare; Hyperdrive → Postgres (Supabase); Drizzle; Better Auth; igreja e papéis; filtro por igreja + RLS testados; deploy com prévia por PR. | Base segura onde tudo o mais se apoia. |
| **1. Substituir o Google Docs** | Repertório (música, versão, BPM, estado "tirada", links por colar/abrir busca, estilo/tema); anotação em graus (texto + marcação); letra; tons por cantor; culto (lista, cantor, tom, publicar, encerrar com snapshot); modo palco do músico e do cantor; lista de músicas já tocadas. | Rodrigo prepara e toca um culto inteiro pelo sistema. |
| **2. Equipe completa** | Escala mensal com funções e indisponibilidade; avisos de repertório publicado; tempo real (tecnologia a decidir); PWA com cache de leitura do culto; observações de VS (nível 1); histórico de tons por pessoa. | Equipe toda usa; escala sai do WhatsApp/planilha. |
| **3. Escolher melhor** | Estatísticas e painel; sugestões (mais tocadas, esquecidas, prontas); filtros combinados; player incorporado; busca de links via API; VS nível 2. | Escolha de repertório apoiada em dados. |
| **4. Vender** | Cadastro de igrejas, planos e cobrança, termos de uso, revisão jurídica de letras/cifras, domínio e marca. | Produto para outras igrejas, sem mudar a arquitetura. |

A tabela abaixo (2026-12-03) continua válida como método: validar antes de construir e pilotar com cuidado.

Sem datas estimadas: esforço e disponibilidade ainda não foram acordados.

| Etapa | Resultado verificável | Condição para avançar |
| --- | --- | --- |
| 0. Definir | Responder perguntas bloqueadoras, revisar notas de exemplo e aprovar PRD/specs. | Responsável concorda com o primeiro recorte. |
| 1. Validar experiência | Experimentar cadastro de repertório, tons e leitura de uma lista. | Consulta prática funciona no dispositivo e contexto escolhidos. |
| 2. Construir núcleo | Músicas, versões, cantores, preferências, cultos e notas. | Critérios das SPEC-0001 a SPEC-0004 satisfeitos no escopo aprovado. |
| 3. Pilotar | Usar no preparo e consulta de um culto controlado, com alternativa de consulta disponível. | Sem perda de dados; usuário consegue preparar e acompanhar a lista. |
| 4. Consolidar | Corrigir fricções e definir backup/exportação e operação. | Responsável aceita o uso continuado. |

## Ideias preservadas para depois

- Escalas e associação das pessoas escaladas ao culto.
- Regras de antecedência e lembretes.
- Letras e cifras, com origem e permissões verificadas.
- Importação das anotações do Google Docs.
- Padrão opcional de escrita em graus.
- Conversão ou transposição, caso a notação seja formalizada.
- Integração com Moisés, se houver caminho oficial adequado.
- Recursos de YouTube/Spotify após validar necessidade e condições.
- Histórico de frequência das músicas e filtros por categorias.
- Múltiplas equipes/igrejas, somente se a demanda surgir.

**Offline é uma decisão de escopo, não uma promessa adiada automaticamente.** Se for necessário ao uso principal, deve entrar na etapa 0 e alterar o planejamento do núcleo.

## Fora desta publicação

Código, infraestrutura, deploy, importação de dados reais, convite de colaboradores e contratação de serviços.
