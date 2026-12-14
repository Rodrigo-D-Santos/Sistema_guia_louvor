import type { Metadata } from "next";
import { FormularioEntrar } from "./formulario";

export const metadata: Metadata = { title: "Entrar" };

export default function Entrar() {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-6 px-6 py-16">
      <h1 className="text-2xl font-semibold">Entrar no TomGuia</h1>
      <p className="text-slate-600">Informe seu e-mail. Enviaremos um link de acesso, sem senha.</p>
      <FormularioEntrar />
    </main>
  );
}
