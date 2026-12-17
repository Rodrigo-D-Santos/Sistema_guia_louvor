# LouvorApp — primeira publicação

Destino: https://tomguia.rodrigo10ieq.workers.dev. O banco do projeto Supabase (criado com o nome TomGuia), em São Paulo, já recebeu as migrations e o cadastro inicial da Décima IEQ. A Data API do Supabase está desativada. Estes são os passos para configurar o acesso a esse banco e publicar o Worker.

**Situação em 14/12/2026:** Worker publicado, senha do papel configurada, Hyperdrive validado e segredo de sessão instalado na Cloudflare. Para continuar em outro computador, comece pela seção 2. A seção 1 registra o provisionamento já concluído.

## 1. Conexão ao banco

1. No projeto do Supabase, defina a senha do papel `tomguia_app` numa sessão administrativa de `psql` com `\password tomguia_app`. O comando pede a senha sem exibi-la. Depois habilite a conexão do papel com `ALTER ROLE tomguia_app LOGIN;`. Guarde a senha no gerenciador.
2. Em **Connect → Direct connection**, obtenha o host do PostgreSQL. Use esse host com porta `5432`, banco `postgres` e usuário `tomguia_app`. A conexão direta deixa o Hyperdrive fazer o pooling, conforme o [guia da Cloudflare para Supabase](https://developers.cloudflare.com/hyperdrive/examples/connect-to-postgres/postgres-database-providers/supabase/).
3. Autentique o CLI local com `npx cf auth login` na conta dona do subdomínio `rodrigo10ieq.workers.dev`. O plano Workers Free inclui Worker e Hyperdrive com [limites de uso](https://developers.cloudflare.com/workers/platform/pricing/).
4. Crie a configuração de Hyperdrive `tomguia-db` com a conexão acima e o cache de consultas **desativado**. Insira a senha diretamente no formulário da Cloudflare ou use entrada segura no terminal. O cache fica desligado porque as políticas RLS dependem de parâmetros definidos a cada transação.
5. Registre o ID da configuração no binding `HYPERDRIVE` de [cloudflare.config.ts](../cloudflare.config.ts). Esse ID identifica o recurso, sem conceder acesso. A variável `HYPERDRIVE_ID` pode sobrescrevê-lo em outro ambiente.

## 2. Autenticação

1. No [Google Auth Platform](https://console.cloud.google.com/auth/clients), crie um cliente OAuth do tipo **Aplicativo da Web**. Cadastre a URI de redirecionamento `https://tomguia.rodrigo10ieq.workers.dev/api/auth/callback/google`. Use o e-mail Google correspondente ao cadastro inicial da igreja durante o teste. Se o app estiver com status **Testing**, inclua a conta na lista de usuários de teste.
2. Defina `BETTER_AUTH_URL` como a URL pública e `GOOGLE_CLIENT_ID` como variável do build. Cadastre `GOOGLE_CLIENT_SECRET` e um `BETTER_AUTH_SECRET` próprio de produção como segredos do Worker. A [integração Google do Better Auth](https://better-auth.com/docs/authentication/google) usa essa URL para o retorno do OAuth.
3. O login vincula o Google a uma conta já existente no LouvorApp com o mesmo e-mail, previamente verificado na aplicação. Para o vínculo, a identidade do Google precisa ter e-mail verificado que seja de Gmail ou gerenciado pelo Google Workspace. O papel vem do vínculo existente com a igreja. O link mágico funciona localmente enquanto o provedor de e-mail de produção estiver pendente.

## 3. Deploy e verificação

1. Execute `npm run deploy` com as variáveis do ambiente de produção. Para instalar os segredos junto com a primeira versão, use `npm run build` e `npx cf deploy --prebuilt --secrets-file <arquivo-local-ignorado>`. O comando vinext usado por `npm run deploy` ainda não expõe essa opção do cf. Guarde somente os segredos do Worker nesse arquivo e mantenha-o fora do Git. Use uma versão de Node compatível com `cf`, como Node 22.23+ ou 24.22+.
2. Em uma sessão sem login, abra a página inicial e siga o link **Entrar** até `/entrar`. Entre com a conta Google cadastrada, abra a Décima IEQ e confira a lista de músicas. Esse fluxo verifica a sessão e a conexão Hyperdrive contra o banco real.
3. Teste a recusa para uma conta Google sem cadastro. Com uma conta cadastrada, confira também a resposta 404 ao acessar o endereço de uma igreja da qual não participa.
4. Confirme a versão publicada e registre os resultados em [estado](00-estado.md) e [handoff](05-handoff.md).

A importação do inventário e do histórico é uma etapa seguinte. Os arquivos reais ficam fora deste repositório e o seed deve preservar a escrita original dos graus.
