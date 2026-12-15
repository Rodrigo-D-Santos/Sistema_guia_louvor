import type { ItemEscala } from "@/lib/db/escalas";
import { agruparPorFuncao, FUNCOES, RESPOSTA, sugerirParaFuncao, type StatusEscala } from "@/lib/dominio/escala";
import { adicionarNaEscala, removerDaEscala, responder, salvarFuncoes } from "./acoes";

// Peças da escala usadas na tela do culto e na visão geral de escalas.

const botao = "flex min-h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-3 text-sm";

const COR: Record<StatusEscala, string> = {
  pendente: "bg-slate-100 text-slate-600",
  confirmado: "bg-emerald-100 text-emerald-800",
  recusado: "bg-red-100 text-red-700",
};

export function Situacao({ status }: { status: StatusEscala }) {
  return <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${COR[status]}`}>{RESPOSTA[status]}</span>;
}

/** Botões de resposta (a própria pessoa, ou o líder registrando por ela). */
export function Resposta({ igreja, item }: { igreja: string; item: ItemEscala }) {
  return (
    <span className="flex gap-1">
      {item.status !== "confirmado" && (
        <form action={responder.bind(null, igreja, item.cultoId, item.id, "confirmado")}>
          <button className={`${botao} border-emerald-300 text-emerald-800`}>Confirmo</button>
        </form>
      )}
      {item.status !== "recusado" && (
        <form action={responder.bind(null, igreja, item.cultoId, item.id, "recusado")}>
          <button className={`${botao} border-red-200 text-red-700`}>Não posso</button>
        </form>
      )}
    </span>
  );
}

/** Escala de um culto, agrupada por função (leitura compacta). */
export function ResumoEscala({ escala }: { escala: ItemEscala[] }) {
  if (escala.length === 0) return <p className="text-sm text-slate-500">Escala ainda não montada.</p>;
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
      {agruparPorFuncao(escala).map((g) => (
        <div key={g.funcao} className="contents">
          <dt className="text-slate-500">{g.funcao}</dt>
          <dd className="flex flex-wrap gap-x-2">
            {g.itens.map((i) => (
              <span key={i.id} className={i.status === "recusado" ? "text-red-600 line-through" : i.minha ? "font-semibold text-indigo-800" : ""}>
                {i.nome}
                {i.status === "confirmado" && <span className="text-emerald-600"> ✓</span>}
              </span>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}

type PessoaEquipe = { id: string; nome: string; funcoes: string[] };

/** Escala na tela do culto: leitura para todos; quem monta escala adiciona e tira por função. */
export function EscalaDoCulto({
  igreja,
  cultoId,
  escala,
  podeResponder,
  montar,
  pessoas,
  vezesNoMes,
}: {
  igreja: string;
  cultoId: string;
  escala: ItemEscala[];
  podeResponder: boolean;
  montar: boolean;
  pessoas: PessoaEquipe[];
  vezesNoMes: Map<string, number>;
}) {
  const grupos = new Map(agruparPorFuncao(escala).map((g) => [g.funcao, g.itens]));
  const funcoes = montar ? [...FUNCOES] : [...grupos.keys()];
  return (
    <section id="escala" className="flex flex-col gap-2">
      <h2 className="text-sm font-medium uppercase tracking-wide text-slate-500">Escala</h2>
      {funcoes.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-600">A escala deste culto ainda não foi montada.</p>
      ) : (
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {funcoes.map((f) => {
            const itens = grupos.get(f) ?? [];
            const jaNaFuncao = new Set(itens.map((i) => i.pessoaId));
            const { daFuncao, outras } = sugerirParaFuncao(pessoas.filter((p) => !jaNaFuncao.has(p.id)), f, vezesNoMes);
            const rotulo = (p: PessoaEquipe) => {
              const n = vezesNoMes.get(p.id) ?? 0;
              return n > 0 ? `${p.nome} (${n}× no mês)` : p.nome;
            };
            return (
              <li key={f} className="flex flex-col gap-2 px-4 py-3">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-medium">{f}</span>
                  {itens.length === 0 && <span className="text-sm text-slate-400">ninguém</span>}
                </div>
                {itens.map((i) => (
                  <div key={i.id} className="flex flex-wrap items-center gap-2">
                    <span className={`min-w-0 flex-1 truncate ${i.minha ? "font-semibold text-indigo-800" : ""}`}>{i.nome}</span>
                    <Situacao status={i.status} />
                    {podeResponder && (i.minha || montar) && <Resposta igreja={igreja} item={i} />}
                    {montar && (
                      <form action={removerDaEscala.bind(null, igreja, cultoId, i.id)}>
                        <button className={`${botao} border-red-200 text-red-700`} aria-label={`Tirar ${i.nome} de ${f}`}>Tirar</button>
                      </form>
                    )}
                  </div>
                ))}
                {montar && daFuncao.length + outras.length > 0 && (
                  <form action={adicionarNaEscala.bind(null, igreja, cultoId, f)} className="flex gap-2">
                    <select name="pessoa" required aria-label={`Escalar em ${f}`} defaultValue="" className="min-h-10 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2 text-sm">
                      <option value="" disabled>+ Escalar em {f}</option>
                      {daFuncao.length > 0 && (
                        <optgroup label={`Fazem ${f}`}>
                          {daFuncao.map((p) => <option key={p.id} value={p.id}>{rotulo(p)}</option>)}
                        </optgroup>
                      )}
                      {outras.length > 0 && (
                        <optgroup label="Outras pessoas">
                          {outras.map((p) => <option key={p.id} value={p.id}>{rotulo(p)}</option>)}
                        </optgroup>
                      )}
                    </select>
                    <button className={botao}>Escalar</button>
                  </form>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/** Marcar funções: chips que ligam e desligam. */
export function FormFuncoes({ igreja, pessoa }: { igreja: string; pessoa: PessoaEquipe }) {
  return (
    <form action={salvarFuncoes.bind(null, igreja, pessoa.id)} className="flex flex-col gap-3">
      <ChipsFuncoes marcadas={pessoa.funcoes} />
      <button className="flex min-h-10 items-center justify-center self-start rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white">Salvar</button>
    </form>
  );
}

export function ChipsFuncoes({ marcadas = [] }: { marcadas?: string[] }) {
  return (
    <fieldset className="flex flex-wrap gap-2">
      <legend className="sr-only">Funções</legend>
      {FUNCOES.map((f) => (
        <label key={f} className="cursor-pointer">
          <input type="checkbox" name="funcao" value={f} defaultChecked={marcadas.includes(f)} className="peer sr-only" />
          <span className="flex min-h-10 items-center rounded-full border border-slate-300 bg-white px-4 text-sm text-slate-700 peer-checked:border-indigo-600 peer-checked:bg-indigo-600 peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-indigo-400">
            {f}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
