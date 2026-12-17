"use client";

import { useRouter } from "next/navigation";
import { authCliente } from "@/lib/auth/cliente";
import { limparGuardados } from "./_ui/offline";

export function BotaoSair({ className = "text-sm text-slate-600 underline" }: { className?: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        await limparGuardados();
        await authCliente.signOut();
        router.push("/");
        router.refresh();
      }}
    >
      Sair
    </button>
  );
}
