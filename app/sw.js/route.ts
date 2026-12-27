// Service worker do LouvorApp (RF-33): guarda no aparelho as páginas abertas e os cultos
// salvos para leitura, para o culto funcionar com internet ruim. Sempre tenta a rede
// primeiro; sem rede, mostra a última versão guardada. Ao sair da conta, tudo é apagado.
//
// Início, entrada e convite nunca são guardados: dependem de a pessoa estar conectada. Guardada,
// a tela "Entrar" voltava a aparecer para quem já tinha entrado sempre que a rede demorava.

const VERSAO = "v1";

const CODIGO = `
const PAGINAS = "louvor-paginas-${VERSAO}";
const ESTATICOS = "louvor-estaticos-${VERSAO}";
const ESPERA_REDE_MS = 4000;

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (evento) => {
  evento.waitUntil((async () => {
    const nomes = await caches.keys();
    await Promise.all(nomes.filter((n) => n.startsWith("louvor-") && n !== PAGINAS && n !== ESTATICOS).map((n) => caches.delete(n)));
    // Aparelhos que já tinham guardado essas telas; os cultos guardados ficam.
    const cache = await caches.open(PAGINAS);
    const pedidos = await cache.keys();
    await Promise.all(pedidos.filter((p) => dependeDoLogin(new URL(p.url))).map((p) => cache.delete(p)));
    await self.clients.claim();
  })());
});

const dependeDoLogin = (url) => /^\\/(?:$|entrar(?:\\/|$)|convite(?:\\/|$))/.test(url.pathname);

const ehEstatico = (url) =>
  url.origin === self.location.origin
    ? url.pathname.startsWith("/assets/") || /\\.(?:css|js|woff2?|png|svg|ico)$/.test(url.pathname) && !url.pathname.startsWith("/sw.js")
    : url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";

const comTempo = (promessa, ms) =>
  new Promise((ok, falha) => {
    const t = setTimeout(() => falha(new Error("tempo")), ms);
    promessa.then((r) => { clearTimeout(t); ok(r); }, (e) => { clearTimeout(t); falha(e); });
  });

const SEM_REDE = \`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Sem internet · LouvorApp</title><body style="font-family:system-ui;padding:2rem;max-width:32rem;margin:auto">
<h1>Sem internet</h1><p>Esta página ainda não foi guardada no aparelho.</p>
<p>Com internet, abra o culto e toque em <b>Guardar para usar sem internet</b>.</p>
<p><a href="javascript:history.back()">Voltar</a></p></body></html>\`;

// O que mostrar sem rede (ou com ela lenta). O app instalado abre em "/", que leva à lista de cultos.
async function guardadaPara(cache, url) {
  if (url.pathname !== "/") return cache.match(url.href, { ignoreVary: true });
  const cultos = (await cache.keys()).map((p) => new URL(p.url)).find((u) => /^\\/[^/]+\\/cultos$/.test(u.pathname) && !u.search);
  return cultos && Response.redirect(cultos.href, 302);
}

async function pagina(pedido) {
  const cache = await caches.open(PAGINAS);
  const url = new URL(pedido.url);
  const rede = fetch(pedido).then(async (resposta) => {
    if (resposta.ok && !resposta.redirected && resposta.type === "basic" && !dependeDoLogin(url)) await cache.put(pedido.url, resposta.clone());
    return resposta;
  });
  try {
    return await comTempo(rede, ESPERA_REDE_MS);
  } catch {
    const guardada = await guardadaPara(cache, url);
    if (guardada) return guardada;
    // Nada guardado: rede lenta ainda pode responder; só sem rede mostra o aviso.
    return rede.catch(() => new Response(SEM_REDE, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } }));
  }
}

async function estatico(pedido) {
  const cache = await caches.open(ESTATICOS);
  const guardado = await cache.match(pedido);
  if (guardado) return guardado;
  const resposta = await fetch(pedido);
  if (resposta.ok || resposta.type === "opaque") await cache.put(pedido, resposta.clone());
  return resposta;
}

self.addEventListener("fetch", (evento) => {
  const pedido = evento.request;
  if (pedido.method !== "GET") return;
  const url = new URL(pedido.url);
  if (url.origin === self.location.origin && (url.pathname.startsWith("/api/") || url.pathname.startsWith("/@") || url.pathname.startsWith("/node_modules/"))) return;
  if (pedido.mode === "navigate") return evento.respondWith(pagina(pedido));
  if (ehEstatico(url)) return evento.respondWith(estatico(pedido));
});

// Avisos no celular (lib/avisos/push.ts). Todo push precisa virar notificação visível.
self.addEventListener("push", (evento) => {
  let a = {};
  try { a = evento.data.json(); } catch {}
  evento.waitUntil(self.registration.showNotification(a.titulo || "LouvorApp", {
    body: a.corpo || "",
    tag: a.marca || undefined,
    icon: "/icone-192.png",
    badge: "/selo-96.png",
    lang: "pt-BR",
    data: { caminho: a.caminho || "/" },
  }));
});

self.addEventListener("notificationclick", (evento) => {
  evento.notification.close();
  const alvo = new URL(evento.notification.data?.caminho || "/", self.location.origin);
  if (alvo.origin !== self.location.origin) return;
  evento.waitUntil((async () => {
    const janelas = await self.clients.matchAll({ type: "window" });
    for (const j of janelas) {
      try { await j.focus(); await j.navigate(alvo.href); return; } catch {}
    }
    await self.clients.openWindow(alvo.href);
  })());
});

self.addEventListener("message", (evento) => {
  const { tipo, urls } = evento.data ?? {};
  if (tipo === "limpar") {
    evento.waitUntil(caches.keys().then((ns) => Promise.all(ns.filter((n) => n.startsWith("louvor-")).map((n) => caches.delete(n)))));
  }
  if (tipo === "guardar" && Array.isArray(urls)) {
    evento.waitUntil((async () => {
      const cache = await caches.open(PAGINAS);
      let ok = 0;
      for (const u of urls) {
        const alvo = new URL(u, self.location.origin);
        if (alvo.origin !== self.location.origin) continue;
        try {
          const r = await fetch(alvo, { credentials: "same-origin" });
          if (r.ok && !r.redirected) { await cache.put(alvo.href, r); ok++; }
        } catch {}
      }
      evento.source?.postMessage({ tipo: "guardado", ok, total: urls.length });
    })());
  }
});
`;

export function GET() {
  return new Response(CODIGO, {
    headers: {
      "Content-Type": "text/javascript; charset=utf-8",
      "Cache-Control": "no-cache",
      "Service-Worker-Allowed": "/",
    },
  });
}
