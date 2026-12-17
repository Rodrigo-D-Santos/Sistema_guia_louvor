# LouvorApp — questões abertas

**Status:** nenhuma resposta inferida foi tratada como aprovação.

## Respostas do relato de 2026-12-14

| ID | Resposta | Situação |
| --- | --- | --- |
| Q-01 | Contas individuais para os integrantes. | Respondida. |
| Q-03 | Anotações servem à equipe ("os músicos podem ir vendo e se ajudando"). Notas pessoais não foram pedidas. | Parcial: confirmar se também haverá notas pessoais. |
| Q-04 | Organizador monta o culto; tom pode ser preenchido por organizador, músico ou cantor. Papéis: administrador, líder, músico, cantor (leitor sem prioridade). | Respondida (ADR-0004 aceita). |
| Q-06 | Escopo ampliado (escala, links, letras, estatísticas, VS, tempo real). | Recorte proposto no roadmap, a aprovar. |
| Q-12 | Uma igreja no início, arquitetura pronta para várias. | Respondida; ver ADR-0004. |
| Q-13 | Next.js na Cloudflare, Postgres (Supabase só como banco), Drizzle, Better Auth. | Respondida (ADR-0003 aceita). |

Novas questões:

| ID | Pergunta |
| --- | --- |
| Q-16 | Letras e graus ficam na mesma anotação ou separados (visão do cantor x do músico)? |
| Q-17 | Cantor pode mudar tom de item que não canta? |
| Q-18 | Escala: funções fixas do sistema ou definidas por igreja? Confirmação de presença obrigatória? |
| Q-19 | Respondida em 2026-12-14: Cloudflare para a aplicação; Postgres no Supabase só como banco; login com Better Auth; tempo real adiado (ADR-0003). |
| Q-20 | Nome do produto para venda (LouvorApp segue como sugestão). |
| Q-21 | Respondida em 2026-12-14: Google OAuth via Better Auth com cadastro fechado no piloto. O envio de link mágico em produção aguarda domínio e provedor de e-mail. Ver [ADR-0006](decisoes/ADR-0006-google-oauth.md) e [publicação](16-publicacao-passos.md). |

## Resolver antes da primeira implementação

| ID | Pergunta | Por que muda o produto |
| --- | --- | --- |
| Q-01 | A primeira versão é pessoal com compartilhamento ou cada integrante acessa sua conta? | Define identidade, autorização e colaboração. |
| Q-02 | Precisa funcionar sem internet durante o culto desde a primeira entrega? | Define armazenamento local, cache, sincronização e recuperação. |
| Q-03 | As anotações são pessoais, da equipe ou ambas? | Define visibilidade e seleção do material. |
| Q-04 | Quem cadastra repertório, monta cultos e altera tons de outras pessoas? | Define permissões e responsabilidade por alterações. |
| Q-05 | Como são duas ou três anotações reais, inclusive repetições e mudanças de parte? | Evita projetar um editor que atrapalha a escrita atual. |
| Q-06 | O primeiro recorte proposto no PRD atende à dor principal? | Delimita o que será construído. |

## Resolver ao detalhar o núcleo

| ID | Pergunta | Encaminhamento sugerido |
| --- | --- | --- |
| Q-07 | Tom pertence à música em geral ou muda entre arranjos para o mesmo cantor? | A proposta usa cantor/versão; validar exemplos reais. |
| Q-08 | Quem publica, encerra e corrige um culto? | Definir revisões e política de correção. |
| Q-09 | Notas mudam por instrumento ou só por pessoa? | Não acrescentar campos sem caso concreto. |
| Q-10 | Medleys e modulações precisam entrar no primeiro ciclo? | Se sim, especificar sem tratar um tom único como suficiente. |
| Q-11 | Qual dispositivo será usado ao tocar? | Orienta testes de legibilidade e navegação. |
| Q-12 | Haverá uma equipe ou outras igrejas desde o começo? | Evita confundir um produto local com plataforma multiempresa. |
| Q-13 | Qual stack, orçamento e forma de operar? | Fazer decisão técnica após os requisitos anteriores. |
| Q-14 | Como exportar e recuperar dados? | Definir backup, formato e restauração antes do piloto real. |
| Q-15 | Qual licença será adotada para código e documentação? | Decisão do responsável, ainda aberta. |

## Pesquisas futuras, sem resultados presumidos

- Moisés: possibilidades oficiais de links, compartilhamento, API ou incorporação.
- YouTube/Spotify: forma de referência desejada e condições aplicáveis.
- Letras/cifras: necessidade real, origem do conteúdo e permissões para cada uso.
- Google Docs: importação manual suficiente ou necessidade de integração.
- Nome LouvorApp: disponibilidade e adequação se houver uso público/comercial.

Nenhuma dessas pesquisas foi realizada nesta entrega. A documentação não conclui que uso interno, iframe ou publicação privada dispensa autorizações.
