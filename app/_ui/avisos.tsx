"use client";

import { useEffect, useState } from "react";
import { desligarAvisos, ligarAvisos } from "./avisos-acoes";

type Estado = "conferindo" | "sem_suporte" | "instalar" | "desligado" | "bloqueado" | "ligado";

const botao = "min-h-10 rounded-lg px-4 text-sm font-medium disabled:opacity-60";

function bytes(base64url: string): Uint8Array<ArrayBuffer> {
  const texto = atob(base64url.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(texto, (c) => c.charCodeAt(0));
}

/** Liga e desliga os lembretes neste aparelho. No iPhone, só funciona com o app na Tela de Início. */
export function LigarAvisos({ chavePublica }: { chavePublica: string }) {
  const [estado, setEstado] = useState<Estado>("conferindo");
  const [ocupado, setOcupado] = useState(false);
  const [recado, setRecado] = useState<{ texto: string; erro?: boolean } | null>(null);

  useEffect(() => {
    (async () => {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
        return setEstado(iphone ? "instalar" : "sem_suporte");
      }
      if (Notification.permission === "denied") return setEstado("bloqueado");
      const registro = await navigator.serviceWorker.getRegistration();
      setEstado((await registro?.pushManager.getSubscription()) ? "ligado" : "desligado");
    })().catch(() => setEstado("sem_suporte"));
  }, []);

  async function ligar() {
    setOcupado(true);
    setRecado(null);
    try {
      const permissao = await Notification.requestPermission();
      if (permissao !== "granted") return setEstado(permissao === "denied" ? "bloqueado" : "desligado");
      const registro = await navigator.serviceWorker.register("/sw.js", { scope: "/" }).then(() => navigator.serviceWorker.ready);
      const opcoes = { userVisibleOnly: true, applicationServerKey: bytes(chavePublica) };
      // Inscrição feita com chaves antigas: o navegador recusa a nova até a velha ser cancelada.
      const inscricao = await registro.pushManager.subscribe(opcoes).catch(async (e) => {
        const antiga = await registro.pushManager.getSubscription();
        if (!antiga) throw e;
        await antiga.unsubscribe();
        return registro.pushManager.subscribe(opcoes);
      });
      const { endpoint, keys } = inscricao.toJSON();
      const r = await ligarAvisos({ endpoint: endpoint ?? "", p256dh: keys?.p256dh ?? "", auth: keys?.auth ?? "" });
      if (r.erro) return setRecado({ texto: r.erro, erro: true });
      setEstado("ligado");
      setRecado({ texto: "Mandei um aviso de teste. Se ele apareceu, está tudo certo." });
    } catch {
      setRecado({ texto: "Não foi possível ligar os avisos agora.", erro: true });
    } finally {
      setOcupado(false);
    }
  }

  async function desligar() {
    setOcupado(true);
    setRecado(null);
    try {
      const inscricao = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();
      if (inscricao) {
        await desligarAvisos(inscricao.endpoint);
        await inscricao.unsubscribe();
      }
      setEstado("desligado");
    } catch {
      setRecado({ texto: "Não foi possível desligar agora.", erro: true });
    } finally {
      setOcupado(false);
    }
  }

  if (estado === "conferindo") return null;
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-3 text-sm">
      <span className="font-medium">Avisos neste celular</span>
      {estado === "instalar" && (
        <p className="text-slate-600">
          No iPhone, abra este site no Safari, toque em Compartilhar, escolha <b>Adicionar à Tela de Início</b> e abra o LouvorApp pelo ícone. O botão de ligar aparece aqui.
        </p>
      )}
      {estado === "sem_suporte" && <p className="text-slate-600">Este navegador não recebe avisos. No Android, use o Chrome.</p>}
      {estado === "bloqueado" && <p className="text-slate-600">Os avisos do LouvorApp estão bloqueados. Libere as notificações deste site nas configurações do navegador e volte aqui.</p>}
      {estado === "desligado" && (
        <>
          <p className="text-slate-600">O app avisa uma semana antes e na véspera quando você estiver na escala. Quem lidera também é lembrado de escolher as músicas.</p>
          <button type="button" onClick={ligar} disabled={ocupado} className={`${botao} self-start bg-indigo-600 text-white`}>
            {ocupado ? "Ligando…" : "Ligar avisos"}
          </button>
        </>
      )}
      {estado === "ligado" && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex-1 text-emerald-700">✓ Ligados</span>
          <button type="button" onClick={ligar} disabled={ocupado} className={`${botao} border border-slate-300`}>Testar</button>
          <button type="button" onClick={desligar} disabled={ocupado} className={`${botao} border border-slate-300 text-slate-600`}>Desligar</button>
        </div>
      )}
      {recado && <p role={recado.erro ? "alert" : "status"} className={recado.erro ? "text-red-700" : "text-slate-600"}>{recado.texto}</p>}
    </div>
  );
}
