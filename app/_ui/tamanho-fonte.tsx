"use client";

import { useEffect, useState } from "react";

// Tamanho da cifra ajustável e lembrado no aparelho (cada músico tem a sua distância da tela).
const CHAVE = "louvorapp:fonte";
const MIN = 12;
const MAX = 28;

export function TamanhoFonte({ alvo }: { alvo: string }) {
  const [tamanho, setTamanho] = useState(16);
  useEffect(() => {
    const salvo = Number(localStorage.getItem(CHAVE));
    if (salvo >= MIN && salvo <= MAX) setTamanho(salvo);
  }, []);
  useEffect(() => {
    document.getElementById(alvo)?.style.setProperty("--fonte-cifra", `${tamanho}px`);
    localStorage.setItem(CHAVE, String(tamanho));
  }, [alvo, tamanho]);
  const botao = "flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-white disabled:opacity-30";
  return (
    <div className="flex items-center gap-1" role="group" aria-label="Tamanho da letra">
      <button type="button" className={`${botao} text-xs`} disabled={tamanho <= MIN} onClick={() => setTamanho((t) => t - 2)} aria-label="Diminuir letra">
        A−
      </button>
      <button type="button" className={`${botao} text-base`} disabled={tamanho >= MAX} onClick={() => setTamanho((t) => t + 2)} aria-label="Aumentar letra">
        A+
      </button>
    </div>
  );
}
