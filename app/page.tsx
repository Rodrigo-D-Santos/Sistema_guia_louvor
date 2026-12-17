import Link from "next/link";
import { redirect } from "next/navigation";
import { igrejasDoUsuario } from "@/lib/db/contexto";
import { obterDb, obterSessao } from "@/lib/servidor";
import { BotaoSair } from "./botao-sair";

export const dynamic = "force-dynamic";

export default async function Inicio() {
  const sessao = await obterSessao();

  if (!sessao) {
    return (
      <main className="flex min-h-screen items-center bg-gradient-to-br from-indigo-950 via-indigo-900 to-indigo-700 px-6 text-white">
        <div className="mx-auto flex max-w-xl flex-col gap-6">
          <h1 className="text-4xl font-semibold tracking-tight">
            Louvor<span className="text-ouro-300">App</span>
          </h1>
          <p className="text-lg text-indigo-100">Repertório, tons por cantor e cultos do ministério de louvor, do ensaio ao palco.</p>
          <Link href="/entrar" className="w-fit rounded-full bg-ouro-300 px-6 py-3 font-semibold text-indigo-950 shadow-lg hover:bg-ouro-400">
            Entrar
          </Link>
          <p className="text-sm text-indigo-200">
            <Link href="/privacidade" className="underline">Privacidade</Link> · <Link href="/termos" className="underline">Termos de uso</Link>
          </p>
        </div>
      </main>
    );
  }

  const igrejas = await igrejasDoUsuario(obterDb(), sessao.user.id);
  // Quem participa de uma igreja só vai direto para os cultos (o caso comum).
  if (igrejas.length === 1) redirect(`/${igrejas[0].slug}/cultos`);

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 px-6 py-16">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-semibold">Olá, {sessao.user.name}</h1>
        <BotaoSair />
      </div>
      {igrejas.length === 0 ? (
        <p className="text-slate-600">Você ainda não participa de nenhuma igreja. Peça um convite ao líder do louvor.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {igrejas.map((igreja) => (
            <li key={igreja.id}>
              <Link
                href={`/${igreja.slug}/cultos`}
                className="block rounded-lg border border-slate-200 bg-white p-4 hover:border-slate-400"
              >
                <span className="font-medium">{igreja.nome}</span>
                <span className="ml-2 text-sm text-slate-500">{igreja.papel}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
