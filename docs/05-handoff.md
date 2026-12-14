# TomGuia — handoff

**Atualização de 2026-12-14.** A fundação está na branch `claude/project-thread-a33sjx`, no PR #1. O Supabase em São Paulo recebeu as migrations e o cadastro inicial da Décima IEQ. A Data API está fechada.

## Publicação e login

- Rodrigo define a senha do papel `tomguia_app` e autentica o CLI na conta Cloudflare. A conexão de produção usa o Hyperdrive com cache desativado, pois as políticas RLS dependem do contexto de cada transação.
- O login Google foi aprovado e implementado para contas existentes com e-mail verificado. O Better Auth guarda os usuários e as sessões no Postgres. A tela oferece link mágico de console apenas no desenvolvimento local. Veja a [ADR de autenticação](decisoes/ADR-0006-google-oauth.md).
- A publicação e o login real ainda precisam ser verificados. O [roteiro da primeira publicação](16-publicacao-passos.md) detalha o cadastro do cliente OAuth, os segredos, o binding e as verificações do piloto.

## Próxima etapa

Usar o inventário JSON/CSV das 112 músicas e o histórico de 50 cultos para preparar o seed. Os dados da igreja ficam fora do Git. O importador deve exigir o contexto da igreja, preservar a notação original e poder rodar duas vezes sem duplicar registros. Registre fatos históricos somente quando constarem na fonte, especialmente o tom executado e a ordem do culto.

A [ADR-0005](decisoes/ADR-0005-cifra-em-graus.md) propõe marcar os trechos musicais para converter os graus em acordes no tom de exibição. O texto original permanece armazenado. A sequência das entregas segue o [roadmap](04-roadmap.md) e os [requisitos ampliados](12-requisitos-2026-12.md).

## Para retomar

Leia [AGENTS.md](../AGENTS.md), [estado](00-estado.md), [regras](06-regras-de-negocio.md), [questões abertas](08-questoes-abertas.md) e a [spec](specs/README.md) da próxima etapa. Os documentos de 2026-12-03 registram propostas iniciais. O [diagnóstico de 2026-12-14](11-diagnostico-2026-12-14.md) e as ADRs [de stack](decisoes/ADR-0003-stack.md) e [de isolamento](decisoes/ADR-0004-multi-igreja-e-acesso.md) registram a evolução.
