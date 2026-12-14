"use client";

import { useRouter } from "next/navigation";
import { authCliente } from "@/lib/auth/cliente";

export function BotaoSair() {
  const router = useRouter();
  return (
    <button
      type="button"
      className="text-sm text-slate-600 underline"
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
