# LouvorApp — handoff

**Atualização de 2026-12-15.** A fundação está na branch `claude/project-thread-a33sjx`, no PR #1. O Supabase em São Paulo recebeu as migrations e o cadastro inicial da Décima IEQ. A Data API está fechada.

## Publicação e login

- Senha de `tomguia_app` definida. A Cloudflare validou a conexão ao criar o Hyperdrive `tomguia-db`. O ID está fixado no binding em `cloudflare.config.ts`. A conexão de produção usa o Hyperdrive com cache desativado, pois as políticas RLS dependem do contexto de cada transação.
- O login Google foi aprovado e implementado para contas existentes com e-mail verificado. O Better Auth guarda os usuários e as sessões no Postgres. A tela oferece link mágico de console apenas no desenvolvimento local. Veja a [ADR de autenticação](decisoes/ADR-0006-google-oauth.md).
- O [Worker de produção](https://tomguia.rodrigo10ieq.workers.dev) está publicado. O login Google foi configurado no piloto em 2026-12-15. O [roteiro da primeira publicação](16-publicacao-passos.md) detalha o cadastro do cliente OAuth, os segredos, o binding e as verificações.

## Continuar conectado (2026-12-27)

Pedido do Rodrigo: entrar uma vez e não precisar entrar de novo. Eram três causas, todas reproduzidas localmente:

- O service worker guardava a tela inicial de quem ainda não tinha entrado. Quando a rede passava de 4 s, o app instalado (que abre em `/`) mostrava "Entrar" a quem já estava conectado. Agora `/`, `/entrar` e `/convite` nunca são guardados, e `/` sem rede leva à lista de cultos guardada.
- `/entrar` mostrava o botão do Google mesmo com a sessão ativa. Agora volta para o início.
- A sessão valia 7 dias e a renovação acontecia ao montar a página, onde não dá para gravar cookie: o banco estendia o prazo e o cookie do aparelho vencia assim mesmo. Agora vale um ano, `obterSessao` só lê, e `app/_ui/manter-sessao.tsx` renova pela rota `/api/auth/get-session` quando o app é aberto (no máximo uma vez por dia).

O botão **Sair** encerra a sessão e apaga as páginas guardadas. Quem deixa de ser membro da igreja perde o acesso na hora, mesmo com a sessão válida. Testes em `tests/manter-login.test.ts`. Sem migração.

## Importação dos dados (2026-12-15)

- Os arquivos revisados (`inventario_musicas.json/.csv`, `historico_cultos.csv`) ficam em `data/privado/`, **ignorado pelo Git**: o repositório é público e os dados têm nomes de pessoas, links dos documentos e trechos de letra. A fonte original está na biblioteca do projeto (pasta `musicas/`).
- O inventário tem **105 entradas**, e não 112. Duas estão marcadas como DUPLICADA na própria extração e são ignoradas, então ficam **103 músicas** e 386 partes. São **50 cultos** com 286 itens. Desses itens, 53 ficam sem música ligada, porque o título não está no inventário ou corresponde a mais de uma versão.
- Modelo: `musica_partes` guarda a cifra em graus **exatamente como escrita**, com uma linha por compasso. `cultos` guarda data, nome do documento, ocasião, observações e link. `culto_itens` registra separadamente o setlist escrito (`fonte = setlist`, com ordem) e as músicas com cifra no documento (`fonte = cifra`). O tom executado não consta na fonte e não foi inventado. Chaves estrangeiras compostas `(igreja_id, ...)` impedem que um item aponte para música de outra igreja, mesmo com a conexão administrativa.
- Escolhas de conversão: o título usa o campo `nome`. O artista vem de `artista` ou, se vazio, de `artista_sugerido`, que é da aba "Lista para Tirar". "Tons de quem canta" e os links ficam em `musicas.observacoes` até existir o cadastro de pessoas, previsto na SPEC-0002.
- `npm run db:importar -- --igreja <slug> [--simular | --sql <arquivo>]`. O script é idempotente: só insere chaves novas e nunca altera o que já existe, o que preserva edições feitas no app. Com `--sql`, gera um script equivalente para o SQL Editor do Supabase. Os testes cobrem o caminho do Drizzle e o do SQL.
- **Produção importada em 2026-12-15** (igreja `decima-ieq`): migrations `0002_importacao` e `0003_rls_importacao` aplicadas e registradas em `drizzle.__drizzle_migrations`; 103 músicas, 386 partes, 50 cultos e 286 itens (233 ligados a músicas, 53 sem ligação). O md5 das partes no banco confere com o calculado localmente a partir do JSON (`50ec8027…f34b2`), ou seja, os graus chegaram byte a byte. A carga foi feita em lotes pelo SQL do gerador, que é idempotente: rodar de novo não duplica nada.
- Ao aplicar migrations fora do `drizzle-kit`, registre também a linha em `drizzle.__drizzle_migrations` (`created_at` = `when` do journal).

## Tela da música (2026-12-15)

- `/[igreja]/musicas/[id]`: partes em ordem, escolha de tom (12 tons maiores, original sublinhado) e modo graus / acordes / graus + acordes. Tom e modo ficam na URL, então o link pode ser compartilhado já no tom do culto.
- Conversão conforme a [ADR-0005](decisoes/ADR-0005-cifra-em-graus.md), agora implementada. Duas leituras da escrita do Rodrigo ainda precisam ser confirmadas: o baixo `/3` como terça do acorde e o significado de `(n)` colado ao grau.
- Para conferir localmente com os dados reais: crie um banco `*_dev`, rode `db:migrar`, `db:seed` e `db:importar -- --igreja decima-ieq`, e entre pelo link mágico no console.

## Cultos e acesso rápido (2026-12-15)

- Menu fixo com **Cultos** e **Músicas** em todas as telas da igreja.
- `/[igreja]/cultos`: lista do mais recente ao mais antigo (os 50 importados aparecem) e formulário **Novo culto** (data sugerida: próximo domingo).
- `/[igreja]/cultos/[id]`: ordem do culto com tom e quem canta; quem tem `montar_culto` adiciona músicas do repertório, sobe/desce e tira; quem tem `editar_tom_item` (inclui cantor e músico, RF-15) ajusta tom e cantor. O link da música abre já no tom do item. Cultos importados mostram também as "cifras no documento".
- Tela da música mostra o **histórico** de cultos; a lista de músicas tem **busca** (sem acento) e "quantas vezes / última vez".
- Migração `0004_itens_com_tom` (colunas `tom`, `cantor`, `observacao` em `culto_itens`, todas opcionais). Aplicada na produção em 2026-12-15 (com aval do Rodrigo; 286 itens intactos) e site publicado (versão `de549bad`).
- Testes em `tests/cultos.test.ts` (montagem, papéis, isolamento e música de outra igreja).
- Prioridade definida pelo Rodrigo: funcionalidades primeiro; a escrita em graus será refinada depois (regras na ADR-0005).

## Redesenho e edição de música (2026-12-15)

- Redesenho para o celular publicado (versão `2492a9d6`): barra inferior, próximo culto em destaque, culto em modo leitura/edição, selo de tom, barra fixa da cifra, A−/A+, atalhos externos (só links). Corrigida a regra global `a { color }` que anulava cores do Tailwind (agora em `@layer base`).
- Edição de música em `/[igreja]/musicas/[id]/editar`: dados, links (só http/https), **cifra tradicional colada** com o tom em que está escrita, **letra completa** (cantor também edita) e partes em graus (criar, salvar, remover). A tela da música ganhou abas **Graus / Cifra / Letra**; a cifra é transposta só na tela (`lib/dominio/cifra.ts`).
- Fontes externas: o Cifra Club proíbe extração automática; letras licenciadas são pagas (Musixmatch) ou fechadas (CCLI). Rodrigo escolheu a opção A (gratuita) em 2026-12-15. Implementado: `/[igreja]/musicas/catalogo` busca na API pública da Deezer (`lib/catalogo/deezer.ts`, sem chave; só links/imagens de domínios da Deezer) e importa nome, artista, BPM, capa e link para ouvir; a importação busca a faixa de novo no servidor pelo id.
- Migração `0005_musica_letra_cifra_links` aplicada na produção em 2026-12-15 com aval do Rodrigo (103 músicas e 386 partes intactas); site publicado (versão `a969a4e2`).

## Convite da equipe (2026-12-16)

- Migração 0011 (tabela `convites`, funções `convite_valido` e `aceitar_convite`) aplicada em produção; Worker 0b9a2fea.
- O administrador gera o link na aba Escalas ("Convidar para o app"), com papel e, se quiser, a pessoa já cadastrada. O link `/convite/<código>` vale uma vez, por 14 dias; o banco guarda só o hash.
- O cadastro pelo Google só cria conta nova se o cookie `louvor_convite` trouxer um convite válido (`validateUserInfo` em `lib/auth/index.ts`). Sem convite, `/entrar?error=sem_convite`.
- Para gente de fora entrar, o app OAuth do Google precisa sair do modo de teste (Google Auth Platform → Público → Publicar app) ou ter os e-mails como usuários de teste.
- Rodrigo aprovou (2026-12-16) os próximos pontos e deu ok para mudar o banco de produção nas funcionalidades aprovadas: indisponibilidade, situação da música, offline/tempo real, estatísticas/sugestões e músicas antigas sem ficha.

## Lembretes no celular: líder e escala (2026-12-27)

- Processo e porquês na [ADR-0008](decisoes/ADR-0008-lembrete-ao-lider.md). Migração `0015_lembretes_lider` (só aditiva).
- Peças: regras em `lib/dominio/lembrete.ts`, envio em `lib/avisos/push.ts`, tarefa em `lib/tarefas/`, entrada do Worker em `worker/index.ts` e horário em `cloudflare.config.ts`.
- Para publicar, nesta ordem: aplicar a migração 0015, publicar o Worker, rodar `npm run avisos:chaves` uma vez e ligar os avisos num celular real.
- Falta testar a entrega num celular real: nos testes, o serviço de entrega foi simulado.

## Sugestões para o culto e explorar músicas (2026-12-27)

- `/[igreja]/cultos/[id]/sugestoes`: 8 opções já tocadas com os motivos, "Ver outras opções", tema do culto e 2 para estrear. `/[igreja]/musicas/explorar`: busca por ritmo e tema em Da igreja, Novas e Em alta; com `?culto=<id>` adiciona direto no culto.
- Ritmo e tema são calculados na leitura (não gravados); a marcação da equipe prevalece. A lista de Músicas usa a mesma classificação nos filtros. Sem migração. Porquês na [ADR-0009](decisoes/ADR-0009-sugestoes-de-repertorio.md).
- Para pôr um louvor no catálogo, acrescente uma linha em `lib/dominio/curadoria.ts`.
- O lembrete ao líder abre em `/sugestoes`.

## Palco sem internet (2026-12-20)

- Sintoma: perdendo a internet no meio do culto, o palco recarregava e voltava à primeira música. Causa: `navigator.onLine` segue `true` com Wi-Fi sem internet; o `router.refresh()` da atualização automática falhava e o vinext fazia navegação completa, servida do cache pelo service worker.
- Correção: `AtualizacaoAutomatica` só atualiza se `/manifest.webmanifest` responde; o palco guarda a música atual em `localStorage` (`louvor:palco:posicao:<culto>`, `lib/dominio/palco.ts`). Publicado no Worker `e43003b6`, sem migração.

## Vídeos em todas as músicas (2026-12-19)

- Computador novo do Rodrigo: repositório em `C:\Projetos\Sistema_guia_louvor`, `cf auth login` feito; falta `.env.local` (senhas com o Rodrigo).
- **Procurar vídeos** em Músicas → Sugestões e números (`app/[igreja]/musicas/painel/acoes.ts`): até 20 músicas sem vídeo por toque, pela YouTube Data API (segredo `YOUTUBE_API_KEY` já no Worker; cota ~100 buscas/dia). Grava só onde não há vídeo. Publicado no Worker `65864d1e`, sem migração.
- Spotify automático depende de Premium no app de desenvolvedor (regra do Spotify de fev/2026). Puxar cifra de sites continua fora (Cifra Club proíbe); proposta em aberto: colar cifra → rascunho em graus para revisão.

## Ciclo do culto e música pronta para tocar (2026-12-17)

Detalhes e porquês na [ADR-0007](decisoes/ADR-0007-ciclo-do-culto.md). Migração `0014_ciclo_do_culto` (só aditiva).
- **Culto:** responsável ("À frente"), **Avisar a equipe** (texto pronto para WhatsApp/compartilhar, o app não envia sozinho), **Usar como base para outro culto** (duplicar), **Encerrar culto** (confere o tom tocado de cada música, congela o culto e alimenta o histórico de tons) e sugestão de "tornar habitual". Só o administrador reabre.
- **Música:** temas, mapa da música, notas de VS, clima, Spotify e link da letra editáveis; "Ouvir aqui" com o player oficial; filtros por tema, clima e já tocadas/nunca tocadas.
- **Palco:** Letra / Graus / Acordes / Cifra (escolha guardada no aparelho), BPM, mapa, notas de VS e pedal Bluetooth (setas e Page Up/Down).
- 131 testes, typecheck e build passando. Conferido no navegador com dados de exemplo (culto, lista filtrada por tema e palco em Acordes).

## Pontos aprovados em 2026-12-16 (todos em produção)

- **Indisponibilidade (RF-41):** migração 0012 (`indisponibilidades`). Aba Escalas → "Dias em que não posso"; ao escalar, quem não pode vai para um grupo à parte com ⚠, e o item escalado ganha "marcou que não pode". "Já em Vocal" aparece quando a pessoa já tem outra função no culto.
- **Situação da música (RF-11/RF-28):** migração 0013 (`situacao`, `situacao_em`, `situacao_por`). Na migração, música com graus ou cifra virou "tirada" (102); o resto "não tirada". Filtro na lista de músicas; o culto mostra "Não tirada"/"Em andamento".
- **Internet ruim e atualização (RF-33/RF-29):** service worker em `app/sw.js/route.ts` (rede primeiro, cópia guardada sem rede, limpa ao sair), manifesto e ícone. Botão "Guardar para usar sem internet" no culto. Culto e palco chamam `router.refresh()` a cada 20–30 s com a tela visível e ninguém digitando. O painel do navegador do Claude não registra service worker; testado no Chrome (cópia guardada e página "Sem internet").
- **Sugestões e números (RF-26/RF-51):** `/[igreja]/musicas/painel`: boas para voltar, prontas para estrear, mais tocadas por período, por situação e estilo.
- **Itens antigos sem ficha:** 34 de 34 ligados (12 a fichas existentes, 12 fichas novas `historico:*`, tons e cantores tirados do título). "Com muito louvor" ficou na versão do Thalles Roberto; "Eu vejo a glória" (Templo Soul) e "Teu Amor Não Falha" (Nívea Soares) confirmadas pelo Rodrigo como referência aproximada.
- **Privacidade e termos:** `/privacidade` e `/termos`, públicas, para o Google tirar o login do modo de teste.
- Worker 52805ee8. Produção com 14 migrações.

## Próxima etapa

**Publicado em 2026-12-15 com aval do Rodrigo:** commit `1359ed5`, Worker `64954a47-b4c5-4e0b-a5d8-3f7647947fbc`.
- A migração `0007_letra_fonte` foi aplicada e registrada (hash `e4d3b12f…`, `created_at` 1797359936991).
- O banco continua íntegro: 104 músicas, 386 partes e 286 itens.
- O segredo `YOUTUBE_API_KEY` foi definido pelo Rodrigo.
- Verificação: `/entrar` respondeu HTTP 200 e `/decima-ieq/cultos` sem sessão respondeu HTTP 307.
- Falta testar com sessão iniciada: adicionar uma música pela busca do culto e conferir a letra e o vídeo.

**Escalas (2026-12-15, migração 0010 aplicada em produção com hash a4b206ee… e when 1797366043047, Worker `d8897121-1c70-439c-89d6-fee543057a71`):**
- `pessoas.funcoes` (lista fixa em `lib/dominio/escala.ts`, resolve a Q-18) e tabela `escalas` (culto, pessoa, função, status pendente/confirmado/recusado) com RLS.
- Aba **Escalas**: minhas escalas (Confirmo / Não posso), próximos cultos com a escala, "o que eu faço" (a própria pessoa marca) e a equipe (o líder edita e cadastra quem não tem acesso).
- No culto, seção Escala; ao editar, o líder escala por função, com quem faz a função primeiro e a carga no mês. Escalados em Ministro/Vocal aparecem primeiro em "Quem canta" (RF-44).
- Ajustes pedidos pelo Rodrigo (sem migração): "Ministro" aparece como "Líder do time" (só o rótulo; o valor gravado continua "Ministro"); o culto mostra só as funções que vai ter: o líder adiciona função e pessoa, põe mais de uma pessoa na mesma função e tira a função inteira com ×; a aba Escalas tem a escala do mês (navegação por mês e "quem serve no mês") abaixo de "Minhas escalas"; "O que eu faço" salva com aviso e fica recolhido num resumo com "Editar".
- Falta: indisponibilidade por data (RF-41), avisos e a escala de mídia (telão), que o Rodrigo ainda vai definir.
- A ficha sem título `b195d8af…` (cópia de "Essência da Adoração", sem uso em cultos) foi apagada com aval do Rodrigo.

**Planilha antiga "Musicas Igreja" (2026-12-15, migração 0009 aplicada em produção com hash 845285a9… e when 1797364900072, Worker `9aee9863-9d4e-490a-83f5-3be2158feb33`):**
- Colunas `musicas.link_spotify`, `link_letra` e `clima` (animada/lenta). A tela da música usa esses links quando existem.
- As 148 linhas da planilha foram cruzadas com o banco: 54 fichas existentes foram completadas só nos campos vazios, e 94 músicas novas entraram com `chave_importacao = 'planilha:<título>|<artista>'`. Medleys ficam com observação "Medley.". Arquivos e gerador em `data/privado/planilha/` (fora do Git).
- Regra do Rodrigo: quando o culto e a planilha têm o mesmo título, a versão da planilha é a que a igreja cantou. Itens de culto sem música foram ligados quando o título limpo bate com uma só ficha. Eram 53 soltos, agora são 34.
- A duplicata "Santo Pra Sempre" criada pela busca (artista "Gabriel Guedes de Almeida") foi juntada à ficha antiga. A busca agora aceita artista contido no outro (`mesmaMusica`/`melhorFicha`).
- Produção: 199 músicas, 137 com vídeo e 131 com Spotify. Há uma ficha antiga com título vazio (id `b195d8af…`), que ainda precisa ser revista.

**Pessoas que cantam e tom habitual (2026-12-15, SPEC-0002, migração 0008 aplicada em produção com hash b8bc1518… e when 1797363615039, Worker `c91df9ee-02bb-4ea6-9999-a2bd66c3c9c6`):**
- Tabelas `pessoas` e `tons_preferidos` com RLS; `culto_itens.pessoa_id`.
- Quem tem acesso à igreja (menos leitor) entra sozinho na lista, ligado à conta; dá para cadastrar quem não tem acesso.
- Ao escolher a pessoa no item, vem o habitual (ou o da última vez). Habitual só muda por ação explícita e guarda o anterior. Itens antigos com o mesmo nome em texto contam no histórico.
- Palco ganhou `error.tsx` que mostra o motivo de falhas no aparelho. A falha do culto de 24/12 no celular do Rodrigo não reproduziu aqui e o servidor não registrou erro (falha no cliente).
- Atalho de ocasião "Cura e libertação".

**Nova identidade visual (2026-12-15, publicada no Worker `0fb6b9d9-f799-4c97-a5e9-74fc5ea81e9c`, sem migração):**
- Definida com a skill `ui-ux-pro-max`, instalada em `~/.claude/skills` depois de revisar o código. A skill só faz buscas locais.
- Cores: roxo como principal (escala `indigo` redefinida em `app/globals.css`), neutros arroxeados (`slate` redefinida) e dourado de destaque (`ouro-*`).
- Fontes: Poppins nos títulos e Inter no texto, carregadas do Google Fonts.
- Telas: cabeçalho em degradê com a marca, barra inferior com a aba ativa marcada, cartão "Próximo culto" em destaque, entrada e página inicial novas.
- Foco visível e respeito a `prefers-reduced-motion` em todo o app.
- Nos testes locais, use `TEST_APP_SENHA` igual à senha do `DATABASE_URL_APP` local. O papel `tomguia_app` é do cluster, e os testes trocam a senha dele, o que derruba o login do banco `_dev`.

**Apagar culto (2026-12-15, publicado no Worker `ba7e6ded-7db7-4a62-959f-829110f2e764`, sem migração):** a função `apagarCulto` apaga um culto criado no app e, por cascata, os itens dele. As músicas do repertório não são apagadas. Só quem tem `montar_culto` pode apagar, e a opção fica no modo Editar ou no culto arquivado. Culto importado dos documentos só pode ser arquivado, porque a importação, que é idempotente pela chave, o recriaria. Testes cobrem outra igreja, os papéis e o culto importado.

**Montagem pelo culto (2026-12-15).**
- Novo culto: `FormularioCulto` (data, dia da semana ao vivo, ocasião em chips, nome opcional via `nomePadraoCulto`). Ao criar, redireciona para `?editar=1`.
- Busca no culto: `BuscaNoCulto` em `app/[igreja]/cultos/[id]/page.tsx`, com repertório e Deezer. Adicionar com um toque chama `adicionarDoRepertorio` ou `adicionarFaixaAoCulto`. O `FormularioItem` com o select foi removido.
- `adicionarDoCatalogo` (`lib/db/cultos.ts`) roda numa transação. Exige `montar_culto` e também `editar_repertorio` quando precisa criar a ficha. A comparação entre versões fica em `mesmaMusica` (`lib/dominio/busca.ts`). Testes em `tests/cultos.test.ts` (reuso, criação, isolamento, papéis e arquivado) e `tests/busca.test.ts`.
- Fontes externas, verificadas em 2026-12-15:
  - Odesli sem chave responde 401 `PUBLIC_API_ACCESS_DEPRECATED`.
  - Spotify em modo de desenvolvimento exige Premium e restringe o client credentials.
  - YouTube Data API: `search.list` permite cerca de 100 buscas por dia de graça, com chave.
  - LRCLIB: grátis e sem chave, com letras enviadas pela comunidade e sem licença das editoras.
  - Decisão do Rodrigo (2026-12-15): o uso é interno, só da igreja. A letra pelo LRCLIB foi aprovada, desde que tenha qualidade. Ele vai criar a chave grátis do YouTube.
- **Letra e vídeo automáticos** (`lib/catalogo/lrclib.ts`, `youtube.ts`, `enriquecer.ts`):
  - Ao adicionar uma faixa da Deezer, pelo culto ou pelo catálogo, o app busca a letra no LRCLIB. Primeiro tenta a gravação exata (título, artista, álbum e duração). Se não achar, busca pelo título e artista.
  - Se `YOUTUBE_API_KEY` existir, o app também busca o vídeo.
  - Só completa o que está vazio. Nunca sobrescreve o que a equipe salvou.
  - A letra automática fica com `musicas.letra_fonte = 'LRCLIB'` e aparece com um aviso para conferir. Quando a equipe salva a letra pela edição, a marca sai.
  - A tela da música tem o botão "Buscar letra automaticamente" para as fichas sem letra.
- **Migração `0007_letra_fonte`:** só acrescenta uma coluna opcional. Precisa ser aplicada na produção antes do deploy, com aval.
- **Qualidade medida em 2026-12-15** com as 103 músicas do inventário:
  - 91 foram encontradas na Deezer.
  - Houve letra para 83 (81%): 50 pela gravação exata e 33 pela busca por título.
  - Não houve letra para 20.
  - Em 62 casos, a duração bateu em até 3 s.
- **Cifra Club:** não é incorporado nem extraído. O site recusa acesso automatizado (HTTP 403), e a cifra continua como link.

**Correções em produção:** commit `3900bd1`, Worker `1b395615-eadf-44be-971f-19fa041b28ff`. O formulário de repertório usa uma coluna limitada à largura disponível no celular. A busca ao vivo tem o Cifra Club como ação principal e a incorporação do Chordify em uma seção opcional. A migração aditiva `0006_arquivar_cultos` está registrada em `drizzle.__drizzle_migrations`. Com aval, a ficha duplicada foi arquivada. Foi verificado que o culto principal continua ativo e os itens das duas fichas foram preservados. A entrada com Google respondeu HTTP 200 e as rotas de edição e arquivo exigiram sessão. Falta conferir o formulário em um celular autenticado.

**Deploy da busca e do player:** commit `2e8f71a`, versão `b7ae7e55-5482-48c3-9429-0fb9a79dc627`, sem migração. CI verde com 74 testes, incluindo validação da URL oficial do player. Após o deploy, a entrada respondeu HTTP 200 com Google e o palco sem sessão redirecionou para `/entrar` (HTTP 307). O navegador de teste recebeu a verificação de segurança do Chordify. Falta confirmar a grade de acordes em um celular com sessão iniciada.

**Palco ao vivo:** em **Buscar cifra**, digite nome, artista ou trecho e abra os resultados do Cifra Club ou do Chordify em outra aba. No Chordify, selecione a gravação, copie o código em **⋯ → Incorporar (Embed)**, volte ao palco e clique em **Ver aqui**. O LouvorApp valida o endereço e monta o [player oficial](https://support.chordify.net/hc/en-us/articles/360002155838-How-to-embed-Chordify-on-your-website-or-blog). O material da faixa fica com o provedor e a seleção é temporária. **Voltar à ordem** recupera o item atual do culto. A busca aponta para os resultados, e a escolha da gravação é manual. O tom exibido pelo player corresponde à gravação selecionada.

Estado em 2026-12-15 (tudo publicado em https://tomguia.rodrigo10ieq.workers.dev, migrações 0000 a 0005 aplicadas): cultos (lista, tela, montagem com tom e cantor), músicas (busca, histórico, edição, cifra colada com transposição, letra, partes em graus), catálogo Deezer e redesenho para o celular.

Ordem combinada com o Rodrigo para continuar:

1. **Modo palco publicado**, commit `0fd33d7`, versão do Worker `e422cfc0-1e6c-4c5b-8ea8-cc1e9a06be31`. Na tela de um culto com repertório, use **Abrir modo palco**. A ordem segue o setlist, com as cifras do documento como alternativa. A tela ocupa a área visível, tem letra grande, botões fixos e setas do teclado. A cifra usa a transposição existente quando o tom de origem é conhecido. Nas músicas que só têm partes em graus, a escrita fica como cadastrada. O teste de isolamento inclui o papel leitor. Em produção, a rota sem sessão redirecionou para `/entrar` (HTTP 307) e a opção Google apareceu. Falta validar o fluxo autenticado em celular. Deploy sem migração.
2. **Pessoas:** convidar membros (por e-mail Google; o app está em modo de teste no Google Cloud, então cada pessoa também precisa ser adicionada como usuária de teste até a verificação do app), definir papel, e cadastro de cantores com tom preferido por música (SPEC-0002). O campo `culto_itens.cantor` hoje é texto livre; ligar a pessoas sem perder o texto.
3. **Escalas:** quem toca e quem canta em cada culto, conflito e excesso de escalação (RF-42 a RF-44, `docs/12-requisitos-2026-12.md`).
4. Depois: duplicar culto, publicar/encerrar com histórico de tons (RF-16), refinar a escrita em graus (regras na ADR-0005).

Regras que valem sempre (AGENTS.md): branch + PR, CI verde, teste de isolamento para cada consulta nova, docs/handoff ao fim de cada etapa, **pedir aval antes de mudança no banco de produção ou deploy**, nunca versionar segredo, dados reais só em `data/privado/`.

## Retomar em outra máquina

Com Git e Node 22.23+ da linha 22 ou 24.22+ da linha 24 instalados, execute:

```sh
git clone --branch claude/project-thread-a33sjx https://github.com/Rodrigo-D-Santos/Sistema_guia_louvor.git
cd Sistema_guia_louvor
npm ci
```

O PR #1 contém o código em andamento. Para desenvolver, configure um Postgres **local** e o arquivo de ambiente conforme o [guia de desenvolvimento](15-configuracao-e-deploy.md). O banco de produção e o Hyperdrive já existem. A senha do banco fica no gerenciador de Rodrigo e o segredo de sessão está no Worker. O arquivo DPAPI da máquina anterior é local e dispensável no novo computador.

Para publicar mudanças, autentique o novo computador com `npx cf auth login`. O login Google está configurado e verificado (2026-12-15): Client ID público em `cloudflare.config.ts`, `GOOGLE_CLIENT_SECRET` como segredo do Worker. O app no Google Cloud (projeto "LouvorApp") está em modo de teste; para outra pessoa entrar, inclua o e-mail dela em Público-alvo → Usuários de teste e cadastre-a na igreja. Para importar em outra máquina, copie os arquivos da biblioteca do projeto Claude (pasta `louvorapp-dados-privados/`, cópia completa de `data/privado/` feita em 2026-12-17) para `data/privado/`. Segredos não ficam no repositório nem nessa pasta: os do Worker estão na Cloudflare, a senha do banco no gerenciador do Rodrigo (pode ser redefinida no Supabase), e o arquivo `.env.tomguia-db.dpapi` só abre na máquina antiga.

## Referências

Leia [AGENTS.md](../AGENTS.md), [estado](00-estado.md), [regras](06-regras-de-negocio.md), [questões abertas](08-questoes-abertas.md) e a [spec](specs/README.md) da próxima etapa. Os documentos de 2026-12-03 registram propostas iniciais. O [diagnóstico de 2026-12-14](11-diagnostico-2026-12-14.md) e as ADRs [de stack](decisoes/ADR-0003-stack.md) e [de isolamento](decisoes/ADR-0004-multi-igreja-e-acesso.md) registram a evolução.
