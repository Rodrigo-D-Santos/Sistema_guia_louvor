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

/** Apaga as páginas guardadas no aparelho (ao sair da conta). */
export async function limparGuardados() {
  const sw = await navigator.serviceWorker?.ready.catch(() => null);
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
 * Atualização sem recarregar (RF-29): de tempos em tempos, com a tela visível e ninguém
 * digitando, pede a versão nova ao servidor. Mudança de tom ou de ordem aparece sozinha.
 */
export function AtualizacaoAutomatica({ segundos = 20 }: { segundos?: number }) {
  const router = useRouter();
  useEffect(() => {
    const ocupado = () => {
      const el = document.activeElement;
      return el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement;
    };
    const tick = () => {
      if (document.visibilityState === "visible" && navigator.onLine && !ocupado()) router.refresh();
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
