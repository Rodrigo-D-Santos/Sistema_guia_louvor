"use client";

import { useEffect } from "react";
import { authCliente } from "@/lib/auth/cliente";

const INTERVALO_MS = 12 * 60 * 60 * 1000;

/**
 * Mantém a pessoa conectada: ao abrir ou voltar ao app, chama a rota de login, que é quem
 * consegue renovar o cookie do aparelho. O servidor só renova se já passou um dia.
 */
export function ManterSessao() {
  useEffect(() => {
    let ultima = 0;
    const renovar = async () => {
      if (document.visibilityState !== "visible" || Date.now() - ultima < INTERVALO_MS) return;
      ultima = Date.now();
      const { error } = await authCliente.getSession().catch(() => ({ error: true }));
      // Sem rede agora: tenta de novo na próxima vez que o app aparecer.
      if (error) ultima = 0;
    };
    renovar();
    document.addEventListener("visibilitychange", renovar);
    return () => document.removeEventListener("visibilitychange", renovar);
  }, []);
  return null;
}
