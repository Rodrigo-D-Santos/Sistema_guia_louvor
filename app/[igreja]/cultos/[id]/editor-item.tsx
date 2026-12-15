"use client";

// Tom e "quem canta" de um item do culto. Ao escolher a pessoa, o tom habitual dela
// (ou o da última vez) já vem preenchido, e o histórico aparece logo abaixo (SPEC-0002).

import { useState } from "react";
import { sugerirTom, type TonsDaPessoa } from "@/lib/dominio/tons-pessoa";

type Props = {
  salvar: (dados: FormData) => Promise<void>;
  salvarComoHabitual: ((dados: FormData) => Promise<void>) | null;
  quemInicial: string;
  tomInicial: string;
  observacao: string;
  original: string | null;
  pessoas: { id: string; nome: string }[];
  cantorSemCadastro: string | null;
  tons: Record<string, TonsDaPessoa>;
  todosOsTons: string[];
};

const campo = "min-h-10 rounded-lg border border-slate-300 bg-white px-2";
const botao =
  "flex min-h-10 items-center justify-center rounded-lg border px-3 text-sm font-medium";

function dataCurta(iso: string) {
  const [a, m, d] = iso.split("-");
  return `${d}/${m}/${a.slice(2)}`;
}

export function EditorItem(props: Props) {
  const [quem, definirQuem] = useState(props.quemInicial);
  const [tom, definirTom] = useState(props.tomInicial);
  const [tomMexido, marcarTomMexido] = useState(false);
  const pessoa = props.pessoas.find((p) => p.id === quem) ?? null;
  const tons = pessoa ? props.tons[pessoa.id] : undefined;
  const habitual = tons?.habitual ?? null;

  function escolherPessoa(valor: string) {
    definirQuem(valor);
    const sugestao = sugerirTom(props.tons[valor]);
    if (sugestao && (!tomMexido || !tom)) definirTom(sugestao);
  }

  return (
    <form action={props.salvar} className="flex w-full flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <select
          name="quem"
          value={quem}
          onChange={(e) => escolherPessoa(e.target.value)}
          aria-label="Quem canta"
          className={`${campo} min-w-36 flex-1`}
        >
          <option value="">Quem canta</option>
          {props.cantorSemCadastro && (
            <option value={`texto:${props.cantorSemCadastro}`}>{props.cantorSemCadastro} (sem cadastro)</option>
          )}
          {props.pessoas.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nome}
            </option>
          ))}
        </select>
        <select
          name="tom"
          value={tom}
          onChange={(e) => {
            definirTom(e.target.value);
            marcarTomMexido(true);
          }}
          aria-label="Tom"
          className={campo}
        >
          <option value="">{props.original ? `Original (${props.original})` : "Tom"}</option>
          {props.todosOsTons.map((t) => (
            <option key={t} value={t}>
              {t}
              {t === habitual ? " ★" : ""}
            </option>
          ))}
        </select>
        <input type="hidden" name="observacao" value={props.observacao} />
        <button className={`${botao} border-indigo-600 bg-indigo-600 text-white`}>Salvar</button>
      </div>

      {pessoa && (
        <div className="rounded-lg bg-white px-3 py-2 text-sm text-slate-600 ring-1 ring-slate-200">
          {!tons || (tons.historico.length === 0 && !habitual) ? (
            <p>
              Primeira vez de {pessoa.nome} nesta música.{tom ? " O tom salvo vira o habitual." : ""}
            </p>
          ) : (
            <>
              <p>
                <span className="font-medium text-slate-800">Habitual de {pessoa.nome}:</span>{" "}
                {habitual ?? "ainda não definido"}
                {tons.anterior && tons.anterior !== habitual ? ` (antes ${tons.anterior})` : ""}
              </p>
              {tons.historico.length > 0 && (
                <p className="mt-1">
                  <span className="font-medium text-slate-800">Últimas vezes:</span>{" "}
                  {tons.historico
                    .slice(0, 4)
                    .map((v) => `${v.tom} em ${dataCurta(v.data)}`)
                    .join(" · ")}
                </p>
              )}
              {tons.frequencia.length > 1 && (
                <p className="mt-1">
                  <span className="font-medium text-slate-800">Frequência:</span>{" "}
                  {tons.frequencia.map((f) => `${f.tom} ${f.vezes}×`).join(" · ")}
                </p>
              )}
            </>
          )}
          {props.salvarComoHabitual && tom && habitual && tom !== habitual && (
            <button formAction={props.salvarComoHabitual} className="mt-2 text-sm font-medium text-indigo-700 underline">
              Salvar e passar a usar {tom} como habitual
            </button>
          )}
        </div>
      )}
    </form>
  );
}
