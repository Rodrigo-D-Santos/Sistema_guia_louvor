"use client";

import { useState } from "react";
import { authCliente } from "@/lib/auth/cliente";

export function FormularioEntrar() {
  const [email, setEmail] = useState("");
  const [estado, setEstado] = useState<"livre" | "enviando" | "enviado" | "erro">("livre");

  async function enviar(evento: React.FormEvent) {
    evento.preventDefault();
    setEstado("enviando");
    const { error } = await authCliente.signIn.magicLink({ email, callbackURL: "/" });
    // Por segurança, a resposta é a mesma exista ou não o e-mail no sistema.
    setEstado(error && error.status !== 400 ? "erro" : "enviado");
  }

  if (estado === "enviado") {
    return (
      <p className="rounded-md bg-emerald-50 p-4 text-emerald-900">
        Se este e-mail estiver cadastrado em alguma igreja, o link de acesso chega em instantes.
      </p>
    );
  }

  return (
    <form onSubmit={enviar} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">E-mail</span>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="rounded-md border border-slate-300 px-3 py-2"
          autoComplete="email"
        />
      </label>
      <button
        type="submit"
        disabled={estado === "enviando"}
        className="rounded-md bg-slate-900 px-4 py-2 text-white disabled:opacity-60"
      >
        {estado === "enviando" ? "Enviando…" : "Receber link de acesso"}
      </button>
      {estado === "erro" && <p className="text-sm text-red-700">Não foi possível enviar agora. Tente de novo.</p>}
    </form>
  );
}
