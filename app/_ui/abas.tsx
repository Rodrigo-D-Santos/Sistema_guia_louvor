"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BotaoSair } from "../botao-sair";

// Navegação principal: barra inferior no celular (alcance do polegar, como nos apps de louvor)
// e links no topo no computador. A aba ativa vem da URL.
const ABAS = [
  { caminho: "cultos", rotulo: "Cultos", icone: "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" },
  { caminho: "escalas", rotulo: "Escalas", icone: "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" },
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
      <header className="sticky top-0 z-20 bg-gradient-to-r from-indigo-950 via-indigo-900 to-indigo-800 text-white shadow-md">
        <div className="mx-auto flex h-14 max-w-3xl items-center gap-1 px-4">
          <Link href="/" className="mr-3 flex items-center gap-2 font-[family-name:var(--font-titulo)] text-lg font-semibold tracking-tight">
            <Marca />
            <span>
              Louvor<span className="text-ouro-300">App</span>
            </span>
          </Link>
          {ABAS.map((a) => (
            <Link
              key={a.caminho}
              href={`/${igreja}/${a.caminho}`}
              aria-current={ativa(a.caminho) ? "page" : undefined}
              className="hidden rounded-full px-4 py-1.5 text-sm text-indigo-100 hover:bg-white/10 aria-[current=page]:bg-white aria-[current=page]:font-medium aria-[current=page]:text-indigo-900 sm:block"
            >
              {a.rotulo}
            </Link>
          ))}
          <span className="ml-auto truncate text-xs text-indigo-200">{nome}</span>
          <span className="ml-3 shrink-0">
            <BotaoSair className="rounded-full border border-white/25 px-3 py-1 text-xs text-indigo-100 hover:bg-white/10" />
          </span>
        </div>
      </header>
      <nav
        aria-label="Navegação principal"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(46,16,101,0.08)] backdrop-blur sm:hidden"
      >
        <div className="grid grid-cols-3">
          {ABAS.map((a) => (
            <Link
              key={a.caminho}
              href={`/${igreja}/${a.caminho}`}
              aria-current={ativa(a.caminho) ? "page" : undefined}
              className="group flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-medium text-slate-500 aria-[current=page]:text-indigo-700"
            >
              <span className="flex h-8 w-16 items-center justify-center rounded-full group-aria-[current=page]:bg-indigo-100">
                <Icone d={a.icone} />
              </span>
              {a.rotulo}
            </Link>
          ))}
        </div>
      </nav>
    </>
  );
}

// Símbolo simples: uma nota musical sobre um círculo dourado.
function Marca() {
  return (
    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-ouro-300 to-ouro-500 text-indigo-950 shadow-sm" aria-hidden>
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 18V5l11-2v13" />
        <circle cx="6" cy="18" r="3" />
        <circle cx="17" cy="16" r="3" />
      </svg>
    </span>
  );
}
