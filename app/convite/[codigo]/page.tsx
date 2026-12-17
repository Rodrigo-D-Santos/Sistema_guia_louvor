import type { Metadata } from "next";
import Link from "next/link";
import { BotaoGoogle } from "@/app/entrar/formulario";
import { verConvite } from "@/lib/db/convites";
import { ROTULO_PAPEL } from "@/lib/dominio/convite";
import { metodosDeEntrada, obterDb, obterSessao } from "@/lib/servidor";
import { aceitar } from "./acoes";

export const metadata: Metadata = { title: "Convite" };
export const dynamic = "force-dynamic";

// Quem recebe o link cai aqui: entra com o Google (a conta é criada só com convite
// válido) e aceita. Depois vai direto para a aba Escalas da igreja.
export default async function Convite({ params }: { params: Promise<{ codigo: string }> }) {
  const { codigo } = await params;
  const [convite, sessao] = await Promise.all([verConvite(obterDb(), codigo), obterSessao()]);
  const { google } = metodosDeEntrada();

  return (
    <main className="flex min-h-screen items-center bg-gradient-to-br from-indigo-950 via-indigo-900 to-indigo-700 px-4">
      <div className="mx-auto flex w-full max-w-md flex-col gap-5 rounded-3xl bg-white p-8 shadow-2xl shadow-indigo-950/40">
        <h1 className="text-2xl font-semibold tracking-tight">
          Louvor<span className="text-indigo-600">App</span>
        </h1>
        {!convite ? (
          <>
            <p className="text-slate-700">Este convite já foi usado ou venceu.</p>
            <p className="text-sm text-slate-500">Peça um link novo ao líder do louvor. Se você já entrou antes, é só abrir o app.</p>
            <Link href="/" className="w-fit rounded-lg border border-slate-300 px-4 py-2 text-sm">Abrir o app</Link>
          </>
        ) : (
          <>
            <p className="text-lg text-slate-800">
              Você foi convidado para a equipe de louvor da <strong>{convite.igrejaNome}</strong>
              {convite.pessoaNome ? <> como <strong>{convite.pessoaNome}</strong></> : null}.
            </p>
            <p className="text-sm text-slate-500">Acesso: {ROTULO_PAPEL[convite.papel]}.</p>
            {sessao ? (
              <form action={aceitar.bind(null, codigo)} className="flex flex-col gap-2">
                <p className="text-sm text-slate-600">Entrando como {sessao.user.email}.</p>
                <button className="min-h-11 rounded-lg bg-indigo-600 px-4 font-medium text-white">Entrar na equipe</button>
              </form>
            ) : google ? (
              <>
                <p className="text-sm text-slate-600">Entre com a sua conta Google para aceitar.</p>
                <BotaoGoogle convite={codigo} />
              </>
            ) : (
              <p className="text-sm text-slate-600">O login ainda está sendo configurado.</p>
            )}
          </>
        )}
      </div>
    </main>
  );
}
