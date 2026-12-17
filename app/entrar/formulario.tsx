"use client";

import { useState } from "react";
import { authCliente } from "@/lib/auth/cliente";
import { NOME_COOKIE_CONVITE } from "@/lib/dominio/convite";

/** Com convite, guarda o código num cookie curto: o servidor só aceita a conta nova se ele valer. */
export function BotaoGoogle({ convite }: { convite?: string } = {}) {
  const [estado, setEstado] = useState<"livre" | "enviando" | "erro">("livre");

  async function entrar() {
    setEstado("enviando");
    try {
      if (convite) {
        const seguro = location.protocol === "https:" ? "; secure" : "";
        document.cookie = `${NOME_COOKIE_CONVITE}=${encodeURIComponent(convite)}; path=/; max-age=1800; samesite=lax${seguro}`;
      }
      const { error } = await authCliente.signIn.social({
        provider: "google",
        callbackURL: convite ? `/convite/${convite}` : "/",
        errorCallbackURL: "/entrar",
      });
      if (error) setEstado("erro");
    } catch {
      setEstado("erro");
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        disabled={estado === "enviando"}
        onClick={entrar}
        className="rounded-md bg-slate-900 px-4 py-2 text-white disabled:opacity-60"
      >
        {estado === "enviando" ? "Abrindo o Google…" : "Entrar com Google"}
      </button>
      {estado === "erro" && (
        <p role="alert" className="text-sm text-red-700">
          Não foi possível abrir o login com Google. Tente novamente.
        </p>
      )}
    </div>
  );
}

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
