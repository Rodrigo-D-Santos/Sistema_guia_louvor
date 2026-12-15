import type { Metadata } from "next";
import { metodosDeEntrada } from "@/lib/servidor";
import { BotaoGoogle, FormularioEntrar } from "./formulario";

export const metadata: Metadata = { title: "Entrar" };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ error?: string }> };

export default async function Entrar({ searchParams }: Props) {
  const { google, linkMagico } = metodosDeEntrada();
  const { error } = await searchParams;

  return (
    <main className="mx-auto flex max-w-md flex-col gap-6 px-6 py-16">
      <h1 className="text-2xl font-semibold">Entrar no LouvorApp</h1>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          Não foi possível entrar. Use a conta cadastrada no LouvorApp e tente novamente.
        </p>
      )}
      {google && <BotaoGoogle />}
      {linkMagico && (
        <>
          <p className="text-slate-600">Informe seu e-mail para receber um link de acesso.</p>
          <FormularioEntrar />
        </>
      )}
      {!google && !linkMagico && (
        <p className="text-slate-600">O acesso ainda está sendo configurado.</p>
      )}
    </main>
  );
}
