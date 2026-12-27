import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { metodosDeEntrada, obterSessao } from "@/lib/servidor";
import { BotaoGoogle, FormularioEntrar } from "./formulario";

export const metadata: Metadata = { title: "Entrar" };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ error?: string }> };

export default async function Entrar({ searchParams }: Props) {
  // Quem já está conectado não precisa entrar de novo.
  if (await obterSessao()) redirect("/");
  const { google, linkMagico } = metodosDeEntrada();
  const { error } = await searchParams;

  return (
    <main className="flex min-h-screen items-center bg-gradient-to-br from-indigo-950 via-indigo-900 to-indigo-700 px-4">
      <div className="mx-auto flex w-full max-w-md flex-col gap-6 rounded-3xl bg-white p-8 shadow-2xl shadow-indigo-950/40">
      <h1 className="text-2xl font-semibold tracking-tight">
        Entrar no Louvor<span className="text-indigo-600">App</span>
      </h1>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error === "sem_convite"
            ? "Você ainda não tem acesso. Peça ao líder do louvor um link de convite e abra o link no celular."
            : "Não foi possível entrar. Use a conta cadastrada no LouvorApp e tente novamente."}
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
      </div>
    </main>
  );
}
