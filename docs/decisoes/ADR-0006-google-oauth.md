# ADR-0006 — Google OAuth para o piloto

**Status** — aceita por Rodrigo em 2026-12-14.

O endereço inicial do LouvorApp é o subdomínio do Worker. Como o envio de e-mails aguarda um domínio, o piloto usa Google OAuth pelo Better Auth para entrar nas contas já cadastradas. Usuários, sessões e vínculos com as igrejas seguem no PostgreSQL.

O cadastro fica fechado no Better Auth. Para vincular uma identidade Google a uma conta local, o e-mail deve corresponder ao cadastro verificado. Aceitamos endereços verificados do Gmail ou gerenciados pelo Google Workspace porque a verificação de um endereço externo pelo Google pode refletir uma posse antiga. Os papéis continuam vinculados ao cadastro local de cada igreja. Consulte a [documentação de validação de identidade do Google](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token).

O link mágico de console funciona em desenvolvimento local. A rota fica desativada em produção para impedir que um link capaz de iniciar sessão seja escrito nos logs. A entrega por e-mail poderá ser configurada quando houver domínio e provedor.

A configuração do cliente OAuth e os testes de produção estão no [roteiro de publicação](../16-publicacao-passos.md).
