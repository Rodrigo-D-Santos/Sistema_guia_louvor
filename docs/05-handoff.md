# TomGuia — handoff

**Última atualização:** 2026-12-14 (Entrega 0).

> **Retomar a partir da Entrega 0:** a fundação está no código (ver [estado](00-estado.md) e [configuração e deploy](15-configuracao-e-deploy.md)). Próximos passos: banco Supabase já criado e migrado; Rodrigo define a senha do app, cria o Hyperdrive e publica ([passos](16-publicacao-passos.md)); escolher o provedor de e-mail; começar a Entrega 1 importando as 112 músicas do Google Doc "Músicas" (inventário JSON/CSV feito em outra frente do projeto).

> **Retomar a partir de 2026-12-14:** leia [diagnóstico](11-diagnostico-2026-12-14.md), [requisitos ampliados](12-requisitos-2026-12.md) e [arquitetura proposta](13-arquitetura-proposta.md). Rodrigo detalhou o processo completo (tirar em graus, tons por cantor, BPM, VS, links, escala, estatísticas, multi-igreja) e inclinou-se por Next.js. A stack proposta é Next.js na Cloudflare (vinext) com Supabase ou D1 (ADR-0003 e [comparativo](14-comparativo-arquitetura.md)), e a versão final aceita é: Next.js na Cloudflare (vinext), Postgres no Supabase só como banco via Hyperdrive, Drizzle, Better Auth, filtro central por igreja + RLS de reforço, tempo real adiado (ADR-0003 e ADR-0004 aceitas). A migração das anotações do Google Docs está em frente separada. O estudo "Arquitetura do site: hoje x Next.js" do projeto Criação de Sites foi lido como artefato. As decisões de infraestrutura do site foram lidas no repositório `site-igreja-10ieq`. Próxima tarefa: aprovação das ADRs e amostra real de anotações em graus; depois, Entrega 0 do roadmap.

## Para retomar em cinco minutos

Leia [estado](00-estado.md), [PRD](02-prd.md), [regras](06-regras-de-negocio.md) e [questões abertas](08-questoes-abertas.md). Depois, abra as [specs](specs/README.md) relacionadas à próxima tarefa.

## O que ocorreu

Rodrigo descreveu uma ferramenta para repertório e listas de culto, memória de tons por cantor, identificação de versões e consulta de anotações próprias em graus. Em seguida, pediu um repositório documental para compartilhar com outra pessoa e possivelmente iniciar o projeto.

O repositório central de ideias foi consultado. Na árvore main consultada, só havia o projeto financeiro, além de modelos e guias; não foi encontrada uma pasta musical. O contexto musical desta publicação vem da conversa disponível.

A criação de repositórios não estava exposta na conexão desta sessão. Rodrigo criou e informou Sistema_guia_louvor; a documentação foi preparada para esse destino, sem necessidade de branch temporária no projeto-ideas.

## O que existe nesta entrega

- Nome sugerido TomGuia.
- Visão, PRD, regras de negócio e modelo conceitual.
- Quatro specs com critérios observáveis.
- Duas ADRs propostas.
- Roadmap, validação, origem e questões abertas.
- AGENTS.md, CLAUDE.md e guia de contribuição.
- Exemplos sintéticos para discussão da notação.

## O que não foi decidido

Acesso da equipe, permissões, notas pessoais, offline, stack, hospedagem, políticas de edição e estratégia final de histórico. As propostas não foram aprovadas para implementação.

## Não alegar

Aplicação pronta; integrações disponíveis; suporte offline; transposição implementada; validação jurídica; testes de software executados; licença escolhida; aprovação integral do desenho.

## Próxima tarefa sugerida

Revisar as perguntas Q-01 a Q-05 com o responsável e o colaborador, usando uma amostra autorizada das anotações atuais. Registrar respostas, revisar o escopo e então produzir o plano de implementação.

## Prompt para outra IA

> Leia AGENTS.md, docs/00-estado.md, docs/05-handoff.md e docs/08-questoes-abertas.md. Resuma o escopo confirmado e as propostas ainda abertas. Antes de implementar, ajude a resolver o acesso da equipe, offline e visibilidade das anotações. Não transforme specs em decisões aprovadas. A tarefa atual é [descrever tarefa].

## Verificação documental

A publicação deve ser conferida pela árvore remota e pelo conteúdo dos arquivos. Testes funcionais e provas de integração só serão possíveis quando houver implementação.
