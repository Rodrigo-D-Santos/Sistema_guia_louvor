# LouvorApp — estado

- **Atualização:** 2026-12-17.
- **Fase:** definição.
- **Responsável:** Rodrigo.
- **Repositório:** [Sistema_guia_louvor](https://github.com/Rodrigo-D-Santos/Sistema_guia_louvor).
- **Produto:** LouvorApp, nome sugerido.
- **Implementação:** Worker publicado com Hyperdrive e cache desligado. O login Google de produção está em modo de teste com cadastro fechado. O Supabase em São Paulo recebeu as migrações até 0005 e o inventário e histórico da Décima IEQ. O modo palco está publicado. Veja o [handoff](05-handoff.md).
- **Validação:** documentação inicial; sem testes com usuários, pesquisa jurídica ou provas de integração.

## Confirmado pelo relato

- O contexto inicial é uma equipe musical de igreja.
- Há interesse em repertório unificado, listas de cultos e histórico.
- A mesma música pode ter tons diferentes para pessoas diferentes.
- É preciso reutilizar e ajustar esses tons ao longo do tempo.
- Rodrigo anota estruturas em graus no Google Docs e copia músicas para documentos de cada culto.
- O Moisés começou a ser usado no ensaio.
- Há interesse em consulta simples e rápida durante a execução.
- Em 2026-12-03 foi solicitada documentação em repositório próprio para compartilhar com outra pessoa.
- O responsável criou e informou o repositório de destino; sua visibilidade consultada é pública.

## Confirmado pelo relato de 2026-12-14

- Rodrigo tira músicas em graus (de ouvido, com Moisés ou a partir de cifra) e acompanha o tom original.
- Cada integrante terá **conta própria**; haverá **níveis de acesso**.
- Começa com uma igreja, mas a arquitetura deve permitir **outras igrejas** (possível venda).
- Inclinação por **Next.js + banco + autenticação**, mantendo os projetos na **Cloudflare** sempre que possível.
- Entram no escopo do produto: BPM, apoio ao VS, letras para cantores, links YouTube/Spotify fáceis, ouvir no sistema, histórico e estatísticas, busca por estilo/tema, escala mensal com disponibilidade, visualização em tempo real.
- O tom de um item pode ser preenchido por organizador, músico ou cantor.

Detalhes em [requisitos ampliados](12-requisitos-2026-12.md) e [diagnóstico](11-diagnostico-2026-12-14.md).

## Decisões aprovadas

- 2026-12-14: **ADR-0003 aceita**: Next.js na Cloudflare (vinext), PostgreSQL no Supabase só como banco (via Hyperdrive), Drizzle, Better Auth, tempo real adiado.
- 2026-12-14: **ADR-0004 aceita**: multi-igreja com `igreja_id`, filtro central obrigatório e RLS como reforço; papéis administrador, líder, músico e cantor (leitor previsto, sem prioridade).
- 2026-12-14: Rodrigo aprovou Google OAuth via Better Auth para o piloto. O link mágico fica disponível no desenvolvimento local enquanto o envio de e-mails em produção estiver pendente.

## Propostas documentadas, ainda não aprovadas

- 2026-12-14: stack Next.js na Cloudflare com Supabase ou D1 ([ADR-0003](decisoes/ADR-0003-stack.md), [comparativo](14-comparativo-arquitetura.md)), multi-igreja e papéis ([ADR-0004](decisoes/ADR-0004-multi-igreja-e-acesso.md)), cifra em graus com marcação leve ([ADR-0005](decisoes/ADR-0005-cifra-em-graus.md)), roadmap em quatro entregas.
- 2026-12-03:

Primeira entrega com repertório, tons por cantor/versão, listas de culto, anotações livres e histórico. Arquitetura web modular com armazenamento relacional é um caminho candidato. Snapshots de cultos encerrados e separação de arranjo/anotação também são propostas.

## Perguntas prioritárias (2026-12-14)

1. Validar o acesso autenticado no Worker publicado ([passos](16-publicacao-passos.md)).
2. Configurar o cliente OAuth Google, o segredo do Worker e verificar o login em produção.
3. Aprovar o recorte da Entrega 1 do [roadmap](04-roadmap.md)?
4. Anotações reais em graus (Q-05): estão no Google Docs "Músicas" e em documentos por culto; a migração está sendo tratada em frente própria.
5. Offline no culto (Q-02): cache de leitura basta?
6. Notas pessoais além das da equipe (Q-03)?

Veja os impactos em [questões abertas](08-questoes-abertas.md).

## Entrega 0 (2026-12-14)

- Next.js 16 via vinext na Cloudflare; Postgres via Hyperdrive; Drizzle; Better Auth (link mágico, cadastro fechado).
- Tabelas: login, `igrejas`, `membros` (papel), `musicas`. RLS em todas.
- Tela de músicas da igreja (listar e adicionar com tom e BPM), tela de entrada e lista de igrejas do usuário.
- 17 testes: regras de tom, música e permissões, e isolamento entre duas igrejas num Postgres real. Fluxo de login e cadastro verificado no navegador em ambiente local.
- CI no GitHub Actions (tipos, testes com Postgres, build).

## Próxima ação

**2026-12-27: lembrete ao líder** ([ADR-0008](decisoes/ADR-0008-lembrete-ao-lider.md), migração 0015, ainda não publicado). Abrir os domingos do mês, líder definido pela escala, aviso no celular até haver 3 músicas, aviso a todos os escalados (7 dias e véspera) e repertório liberado para quem lidera.

**2026-12-27: sugestões para o culto e explorar músicas por ritmo e tema** ([ADR-0009](decisoes/ADR-0009-sugestoes-de-repertorio.md), sem migração). Implementado e testado localmente; publicação pendente. Detalhes no [handoff](05-handoff.md).

**2026-12-17: ciclo do culto e música pronta para tocar** ([ADR-0007](decisoes/ADR-0007-ciclo-do-culto.md), migração 0014). Responsável, avisar a equipe, duplicar, encerrar com tom tocado e histórico, temas e filtros, mapa e notas de VS, player oficial, palco por papel com pedal. Próximos candidatos: gestão de membros e papéis numa tela (hoje o convite define o papel), notificação de escala/repertório (precisa de domínio/provedor de e-mail ou push), VS nível 2 (qual arquivo/multitrack por item).

**Novo culto → Montar repertório (publicado em 2026-12-15, Worker `64954a47`, migração 0007 aplicada).** Novo culto pede só a data, mostra o dia da semana e oferece atalhos de ocasião (Santa Ceia, Primícias, Família, Missões ou texto livre). Sem nome, o culto se chama pela ocasião ou "Culto de <dia>". Ao criar, abre direto a montagem. Na tela do culto, uma busca só procura no repertório da igreja e no catálogo Deezer, com filtros Todas / Já tocadas / Ainda não tocadas. Um toque adiciona a versão: a ficha da igreja com mesmo título e artista é reaproveitada, ou uma nova é criada com nome, artista, BPM, capa e link da Deezer. Tom e cantor se ajustam depois na lista. A tela da música mostra links prontos para Cifra Club, Letras, YouTube e Spotify, com a busca já preenchida com título e artista, sem cadastro. Depois, com aval do Rodrigo, foi incluída a letra automática pelo LRCLIB, marcada com a fonte e editável, com cobertura de 81% no inventário. O vídeo exato do YouTube é buscado quando a chave `YOUTUBE_API_KEY` existe. A migração 0007 acrescenta uma coluna opcional. O acesso grátis do Odesli foi desativado (HTTP 401, testado em 2026-12-15). O Spotify exige Premium e um app de desenvolvedor.

A correção do formulário em celular, a busca de cifra com menos passos e o arquivamento reversível estão em produção. A migração 0006 foi aplicada e a ficha duplicada autorizada foi arquivada e verificada no banco. Falta conferir o formulário com sessão iniciada no aparelho.

O atalho **Buscar cifra** está em produção para material fora do repertório. A busca no Cifra Club ou Chordify abre em outra aba. Após escolher a gravação, o código do player oficial do Chordify pode ser colado no palco para consulta dentro do app. A verificação de segurança do provedor impediu confirmar o carregamento da grade no navegador de teste.

Em 2026-12-15 foram publicados cultos, edição de música (cifra colada com transposição, letra, graus), catálogo Deezer, o redesenho para o celular e o modo palco a partir do culto. A última migração de produção é a 0005. Próximo: validar o modo palco em um celular com sessão iniciada e seguir com Pessoas, depois Escalas. Detalhes no [handoff](05-handoff.md#próxima-etapa).

## Entrega de 2026-12-14

Diagnóstico, requisitos ampliados, arquitetura proposta, ADRs 0003 a 0005, roadmap refeito e questões atualizadas. Nenhum código criado.

## Entrega de 2026-12-03

Documentação com visão, PRD, regras, modelo conceitual, quatro specs, ADRs propostas, roadmap, validação e instruções para IA. Nenhuma integração foi testada ou prometida.

## Links

[Visão](01-visao.md) · [PRD](02-prd.md) · [Arquitetura](03-arquitetura.md) · [Roadmap](04-roadmap.md) · [Handoff](05-handoff.md)
