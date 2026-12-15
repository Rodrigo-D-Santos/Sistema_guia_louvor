"use client";

import { useRouter } from "next/navigation";
import { authCliente } from "@/lib/auth/cliente";

export function BotaoSair({ className = "text-sm text-slate-600 underline" }: { className?: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        await authCliente.signOut();
        router.push("/");
        router.refresh();
      }}
    >
      Sair
    </button>
  );
}
