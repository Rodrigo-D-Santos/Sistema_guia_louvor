"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BotaoSair } from "../botao-sair";

// Navegação principal: barra inferior no celular (alcance do polegar, como nos apps de louvor)
// e links no topo no computador. A aba ativa vem da URL.
const ABAS = [
  { caminho: "cultos", rotulo: "Cultos", icone: "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" },
  { caminho: "musicas", rotulo: "Músicas", icone: "M9 18V5l12-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM21 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z" },
];

function Icone({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

export function Abas({ igreja, nome }: { igreja: string; nome: string }) {
  const rota = usePathname();
  const ativa = (c: string) => rota.startsWith(`/${igreja}/${c}`);
  return (
    <>
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-12 max-w-3xl items-center gap-1 px-4">
          <Link href="/" className="mr-2 font-semibold tracking-tight">
            Louvor<span className="text-indigo-600">App</span>
          </Link>
          {ABAS.map((a) => (
            <Link
              key={a.caminho}
              href={`/${igreja}/${a.caminho}`}
              aria-current={ativa(a.caminho) ? "page" : undefined}
              className="hidden rounded-md px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100 aria-[current=page]:bg-slate-900 aria-[current=page]:text-white sm:block"
            >
              {a.rotulo}
            </Link>
          ))}
          <span className="ml-auto truncate text-xs text-slate-400">{nome}</span>
          <span className="ml-3 shrink-0">
            <BotaoSair />
          </span>
        </div>
      </header>
      <nav
        aria-label="Navegação principal"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden"
      >
        <div className="grid grid-cols-2">
          {ABAS.map((a) => (
            <Link
              key={a.caminho}
              href={`/${igreja}/${a.caminho}`}
              aria-current={ativa(a.caminho) ? "page" : undefined}
              className="flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs text-slate-500 aria-[current=page]:text-indigo-600"
            >
              <Icone d={a.icone} />
              {a.rotulo}
            </Link>
          ))}
        </div>
      </nav>
    </>
  );
}
