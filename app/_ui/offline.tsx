"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/** Registra o service worker (páginas guardadas para internet ruim) e avisa quando está sem rede. */
export function AppOffline() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
    const atualizar = () => setOnline(navigator.onLine);
    atualizar();
    window.addEventListener("online", atualizar);
    window.addEventListener("offline", atualizar);
    return () => {
      window.removeEventListener("online", atualizar);
      window.removeEventListener("offline", atualizar);
    };
  }, []);
  if (online) return null;
  return (
    <div role="status" className="sticky top-0 z-50 bg-amber-400 px-4 py-1.5 text-center text-sm font-medium text-amber-950">
      Sem internet: mostrando a última versão guardada no aparelho.
    </div>
  );
}

/** Ao sair da conta: apaga as páginas guardadas e desliga os avisos deste aparelho. */
export async function limparGuardados() {
  // getRegistration (e não ready): sem service worker, ready nunca responde e o Sair travaria.
  const sw = await navigator.serviceWorker?.getRegistration().catch(() => null);
  // O endereço cancelado passa a dar "não existe mais" e o servidor o apaga no próximo envio.
  await sw?.pushManager?.getSubscription().then((i) => i?.unsubscribe()).catch(() => {});
  sw?.active?.postMessage({ tipo: "limpar" });
}

/** Guarda o culto, o modo palco e as músicas para abrir sem internet. */
export function GuardarCulto({ urls }: { urls: string[] }) {
  const [estado, setEstado] = useState<"livre" | "guardando" | "pronto" | "erro">("livre");
  const [contagem, setContagem] = useState("");
  async function guardar() {
    if (!("serviceWorker" in navigator)) return setEstado("erro");
    setEstado("guardando");
    const sw = await navigator.serviceWorker.ready;
    const resposta = new Promise<{ ok: number; total: number }>((ok) => {
      const ouvir = (e: MessageEvent) => {
        if (e.data?.tipo === "guardado") {
          navigator.serviceWorker.removeEventListener("message", ouvir);
          ok(e.data);
        }
      };
      navigator.serviceWorker.addEventListener("message", ouvir);
    });
    sw.active?.postMessage({ tipo: "guardar", urls });
    const r = await resposta;
    setContagem(`${r.ok} de ${r.total} páginas`);
    setEstado(r.ok > 0 ? "pronto" : "erro");
  }
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <button
        type="button"
        onClick={guardar}
        disabled={estado === "guardando"}
        className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 font-medium text-slate-700 disabled:opacity-60"
      >
        {estado === "guardando" ? "Guardando…" : estado === "pronto" ? "Guardado no aparelho ✓" : "Guardar para usar sem internet"}
      </button>
      {estado === "pronto" && <span className="text-slate-500">{contagem}</span>}
      {estado === "erro" && <span className="text-red-700">Não foi possível guardar agora.</span>}
    </div>
  );
}

/**
 * Confere se o servidor responde de fato. `navigator.onLine` continua `true` com Wi-Fi sem
 * internet ou dados móveis caídos, e aí um `router.refresh()` falha e o roteador recarrega a
 * página inteira (que volta à primeira música do palco). Só atualiza quando a rede responde.
 */
async function servidorResponde(ms = 3000): Promise<boolean> {
  if (!navigator.onLine) return false;
  const controle = new AbortController();
  const t = window.setTimeout(() => controle.abort(), ms);
  try {
    const r = await fetch(`/manifest.webmanifest?ping=${Date.now()}`, { cache: "no-store", signal: controle.signal });
    return r.ok;
  } catch {
    return false;
  } finally {
    window.clearTimeout(t);
  }
}

/**
 * Atualização sem recarregar (RF-29): de tempos em tempos, com a tela visível e ninguém
 * digitando, pede a versão nova ao servidor. Mudança de tom ou de ordem aparece sozinha.
 * Sem resposta do servidor, não tenta: fica com o que já está na tela.
 */
export function AtualizacaoAutomatica({ segundos = 20 }: { segundos?: number }) {
  const router = useRouter();
  useEffect(() => {
    const ocupado = () => {
      const el = document.activeElement;
      return el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement;
    };
    let conferindo = false;
    const tick = async () => {
      if (conferindo || document.visibilityState !== "visible" || !navigator.onLine || ocupado()) return;
      conferindo = true;
      try {
        if (await servidorResponde()) router.refresh();
      } finally {
        conferindo = false;
      }
    };
    const id = window.setInterval(tick, segundos * 1000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [router, segundos]);
  return null;
}
