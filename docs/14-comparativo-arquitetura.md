# LouvorApp — comparativo de arquitetura: Cloudflare x Supabase x Vercel

**Status:** decidido em 2026-12-14. Rodrigo escolheu a opção 2 e depois a refinou para um caminho mais padrão de mercado: **Supabase só como Postgres**, login com **Better Auth**, **Drizzle**, filtro central por igreja + RLS de reforço, tempo real adiado. A decisão final está na [ADR-0003](decisoes/ADR-0003-stack.md); o texto abaixo é o raciocínio que levou a ela. Complementa a [arquitetura proposta](13-arquitetura-proposta.md) e a [ADR-0003](decisoes/ADR-0003-stack.md).

## Ponto de partida

- Rodrigo quer **concentrar os projetos na Cloudflare**, onde o site da igreja já está (Workers, KV, cron, prévias por PR).
- O estudo "Arquitetura do site: hoje x Next.js" (projeto Criação de Sites, dez/2026) concluiu: o site da igreja fica no Astro e **o Next.js vale para aplicação com login, painel e dados por usuário**, publicado na Cloudflare com **vinext** (OpenNext como plano B). Back-end nativo sugerido: **Hono + D1**, e NestJS só quando houver uma API grande. O LouvorApp é exatamente o caso "aplicação" que aquele estudo reservou para o Next.
- A primeira proposta deste repo sugeria **Vercel + Supabase**. A seção abaixo explica o porquê e o que muda.

## Por que Supabase e Vercel apareceram, e o que fica de pé

**Vercel** foi escolhida por ser o caminho de menor atrito para Next.js (é a empresa que faz o Next). Esse argumento perdeu força:
- O **vinext 1.0** (Cloudflare, 2026-09-28) roda Next.js em produção na Cloudflare, com Server Actions e middleware. A lacuna principal é `use cache`, que o LouvorApp não precisa ([anúncio](https://blog.cloudflare.com/vinext-nextjs-on-vite/)).
- O plano grátis da Vercel é só para uso não comercial. Vender o sistema exigiria plano pago. Na Cloudflare, o plano grátis não tem essa restrição.
- Rodrigo já domina o fluxo da Cloudflare.

➡️ **Conclusão: a hospedagem da aplicação deve ser a Cloudflare.** Vercel sai da proposta.

**Supabase** foi escolhido por entregar prontas três coisas que o LouvorApp precisa e que a Cloudflare não traz prontas:
1. **Isolamento entre igrejas no próprio banco** (Row Level Security do Postgres). Mesmo que o código esqueça um filtro, o banco não entrega dados de outra igreja.
2. **Login** (link mágico, Google) integrado a esse isolamento.
3. **Tempo real** (avisar todas as telas quando alguém muda o tom).

A pergunta real, portanto, não é "Cloudflare ou Supabase", e sim: **o banco, o login e o tempo real ficam também na Cloudflare (D1 + biblioteca de login + Durable Objects) ou num serviço especializado (Supabase)?**

## As três opções

| | **1. Tudo na Cloudflare** | **2. Cloudflare + Supabase** (híbrido) | **3. Vercel + Supabase** (proposta inicial) |
| --- | --- | --- | --- |
| Aplicação Next.js | Workers (vinext) | Workers (vinext) | Vercel |
| Banco | **D1** (SQLite) | **Postgres** (Supabase) | Postgres (Supabase) |
| Login | **Better Auth** (biblioteca, tabelas no D1; plugin de organizações) | **Supabase Auth** | Supabase Auth |
| Isolamento entre igrejas | **No código**: camada de acesso que sempre filtra por `igreja_id` + testes. Alternativa: **um D1 por igreja**. | **No banco** (RLS) + no código | No banco (RLS) + no código |
| Tempo real | **Durable Objects** + WebSocket, escrito por nós | Supabase Realtime, pronto | Supabase Realtime, pronto |
| Onde ficam os painéis | 1 (Cloudflare) | 2 (Cloudflare + Supabase) | 2 (Vercel + Supabase) |
| Custo com 1 igreja | R$ 0 | R$ 0 | R$ 0 |
| Custo ao vender | Workers Paid US$ 5/mês cobre muito | Workers Paid + Supabase Pro | Vercel Pro + Supabase Pro |
| Limites relevantes | D1: 500 MB por banco no grátis, 10 GB no pago ([limites](https://developers.cloudflare.com/d1/platform/limits)). Sobra para uma igreja; para muitas igrejas num banco só, 10 GB pode virar teto (aí entra "um D1 por igreja"). | Supabase grátis pausa após 7 dias sem atividade ([fonte](https://supabase.com/docs/guides/platform/free-project-pausing)). | Os mesmos do Supabase. Vercel grátis só para uso não comercial. |
| Código a escrever e manter | **Mais**: auth, permissões, tempo real | **Menos** | Menos |
| Aprendizado | Cloudflare a fundo (D1, Durable Objects) | Next + Postgres/SQL + RLS, muito pedidos no mercado | Igual à 2 |
| Saída (trocar de fornecedor) | SQLite exporta fácil; código preso às APIs da Cloudflare (D1, DO) | Postgres padrão roda em qualquer lugar; app já portátil | Igual à 2 |

### Como cada uma lida com o que importa no LouvorApp

- **"Vender sem mudar a arquitetura"**: as três aguentam. A 2 e a 3 têm a proteção extra do RLS, que é a garantia mais forte contra vazamento entre igrejas, o pior erro possível num SaaS de igrejas. Na 1, a mesma garantia depende de disciplina no código e de testes, ou da opção de um banco por igreja (isolamento físico, mas com migrações aplicadas em N bancos e estatísticas entre igrejas mais difíceis).
- **Estatísticas e histórico** (mais tocadas, tons usados, cultos passados): SQL comum resolve nas duas engines. Postgres tem mais recursos (visões materializadas, funções de janela, busca textual em português), o que ajuda nos filtros por tema e na busca.
- **Tempo real** (RF-29): na 2 é configuração; na 1 é um componente a construir e testar (Durable Object por culto, conexão WebSocket, reconexão).
- **Internet ruim no culto** (RF-33): igual nas três; é feito no navegador (PWA).

## Recomendação

**Opção 2: aplicação na Cloudflare, banco, login e tempo real no Supabase.**

- Mantém na Cloudflare tudo que é "projeto": código, deploy, prévias por PR, domínio, cron, KV. É o mesmo lugar e o mesmo fluxo do site da igreja.
- Usa o Supabase só para o que ele faz melhor que qualquer coisa que valha a pena escrever do zero: Postgres com RLS, login e tempo real. São três problemas difíceis de acertar sozinho e críticos para vender.
- É a de menor código próprio para uma pessoa manter, e a de saída mais fácil: Postgres é padrão e o app não depende da Vercel.

**Quando escolher a Opção 1:** se "tudo num painel só" e custo mínimo ao escalar pesarem mais que escrever e manter login, permissões e tempo real; ou se a vontade for aprofundar a Cloudflare como plataforma. É viável e coerente com o estudo do site (Hono + D1). Nesse caso, a sugestão é **um banco D1 compartilhado com `igreja_id` + camada de acesso obrigatória + testes de isolamento**, e deixar "um D1 por igreja" para quando houver clientes grandes.

**Opção 3** fica descartada: não traz nada que a 2 não traga e tira a aplicação da Cloudflare.

## Pontos técnicos da opção 2 (para não haver surpresa)

- O cliente `supabase-js` funciona dentro de Workers (usa `fetch`). As consultas vão com o token do usuário logado, então o RLS se aplica.
- Para consultas pesadas direto em SQL (ex.: relatórios com Drizzle), a Cloudflare tem o **Hyperdrive**, que mantém conexões com o Postgres do Supabase.
- O plano grátis do Supabase pode pausar após 7 dias sem atividade. O cron da Cloudflare (que já usamos no site) faz uma consulta diária e evita isso.
- O tamanho do Worker do Next precisa caber em 3 MB comprimidos no plano grátis (10 MB no pago), como apontou o estudo do site. Medir no esqueleto (Entrega 0).

## Próximo passo

Rodrigo escolhe entre 1 e 2. A escolhida vira a ADR-0003 aceita, e a Entrega 0 começa provando exatamente os pontos de risco dela: login, isolamento entre duas igrejas de teste, tamanho do Worker e um aviso em tempo real.
