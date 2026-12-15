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
      <main className="mx-auto flex max-w-xl flex-col gap-6 px-6 py-16">
        <h1 className="text-3xl font-semibold">LouvorApp</h1>
        <p className="text-slate-600">Repertório, tons por cantor e cultos do ministério de louvor.</p>
        <Link href="/entrar" className="w-fit rounded-md bg-slate-900 px-4 py-2 text-white">
          Entrar
        </Link>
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
