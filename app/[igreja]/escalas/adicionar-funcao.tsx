"use client";

import { useState } from "react";
import { FUNCOES, rotuloFuncao, sugerirParaFuncao } from "@/lib/dominio/escala";
import { rotuloPessoa } from "./rotulo";

type PessoaEquipe = { id: string; nome: string; funcoes: string[] };

// Escolhe a função e, em seguida, a pessoa: quem faz a função escolhida aparece primeiro,
// com quantas vezes já está escalado no mês. Serve para abrir uma função nova no culto
// ou pôr mais uma pessoa (mais um vocal, mais um líder do time).
export function AdicionarFuncao({
  acao,
  pessoas,
  vezesNoMes,
  jaEscalados,
  indisponiveis,
  funcoesNoCulto,
}: {
  acao: (dados: FormData) => Promise<void>;
  pessoas: PessoaEquipe[];
  vezesNoMes: Record<string, number>;
  jaEscalados: Record<string, string[]>;
  indisponiveis: string[];
  funcoesNoCulto: Record<string, string[]>;
}) {
  const [funcao, setFuncao] = useState<string>(FUNCOES[0]);
  const fora = new Set(jaEscalados[funcao] ?? []);
  const livres = pessoas.filter((p) => !fora.has(p.id) && !indisponiveis.includes(p.id));
  const bloqueados = pessoas.filter((p) => !fora.has(p.id) && indisponiveis.includes(p.id));
  const { daFuncao, outras } = sugerirParaFuncao(livres, funcao, new Map(Object.entries(vezesNoMes)));
  const rotulo = (p: PessoaEquipe) => rotuloPessoa(p, vezesNoMes[p.id] ?? 0, funcoesNoCulto[p.id]);
  return (
    <form action={acao} className="flex flex-col gap-2 rounded-xl border border-indigo-200 bg-indigo-50/50 p-3">
      <span className="text-sm font-medium text-indigo-900">Adicionar à escala</span>
      <div className="grid min-w-0 grid-cols-[1fr_auto] gap-2 sm:grid-cols-[auto_1fr_auto]">
        <select
          name="funcao"
          value={funcao}
          onChange={(e) => setFuncao(e.target.value)}
          aria-label="Função"
          className="col-span-2 min-h-10 min-w-0 rounded-lg border border-slate-300 bg-white px-2 text-sm sm:col-span-1"
        >
          {FUNCOES.map((f) => (
            <option key={f} value={f}>{rotuloFuncao(f)}</option>
          ))}
        </select>
        <select name="pessoa" required defaultValue="" key={funcao} aria-label="Pessoa" className="min-h-10 min-w-0 rounded-lg border border-slate-300 bg-white px-2 text-sm">
          <option value="" disabled>Escolha a pessoa</option>
          {daFuncao.length > 0 && (
            <optgroup label={`Fazem ${rotuloFuncao(funcao)}`}>
              {daFuncao.map((p) => <option key={p.id} value={p.id}>{rotulo(p)}</option>)}
            </optgroup>
          )}
          {outras.length > 0 && (
            <optgroup label="Outras pessoas">
              {outras.map((p) => <option key={p.id} value={p.id}>{rotulo(p)}</option>)}
            </optgroup>
          )}
          {bloqueados.length > 0 && (
            <optgroup label="Marcaram que não podem neste dia">
              {bloqueados.map((p) => <option key={p.id} value={p.id}>⚠ {p.nome}</option>)}
            </optgroup>
          )}
        </select>
        <button className="min-h-10 rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white">Escalar</button>
      </div>
    </form>
  );
}
