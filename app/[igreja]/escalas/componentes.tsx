import type { ItemEscala } from "@/lib/db/escalas";
import { agruparPorFuncao, FUNCOES, RESPOSTA, rotuloFuncao, sugerirParaFuncao, type StatusEscala } from "@/lib/dominio/escala";
import { adicionarNaEscala, removerDaEscala, removerFuncao, responder, salvarFuncoes } from "./acoes";
import { AdicionarFuncao } from "./adicionar-funcao";
import { rotuloPessoa } from "./rotulo";

// Peças da escala usadas na tela do culto e na aba Escalas.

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
          <dt className="text-slate-500">{rotuloFuncao(g.funcao)}</dt>
          <dd className="flex flex-wrap gap-x-2">
            {g.itens.map((i) => (
              <span key={i.id} className={i.status === "recusado" ? "text-red-600 line-through" : i.minha ? "font-semibold text-indigo-800" : ""}>
                {i.nome}
                {i.indisponivel && i.status !== "recusado" && <span className="text-amber-600" title="Marcou que não pode neste dia"> ⚠</span>}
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

/**
 * Escala na tela do culto. Só aparecem as funções que este culto vai ter: o líder adiciona
 * função e pessoa (mais de um vocal, mais de um líder do time...) e tira uma função inteira com ×.
 */
export function EscalaDoCulto({
  igreja,
  cultoId,
  escala,
  podeResponder,
  montar,
  pessoas,
  vezesNoMes,
  indisponiveis = new Set<string>(),
}: {
  igreja: string;
  cultoId: string;
  escala: ItemEscala[];
  podeResponder: boolean;
  montar: boolean;
  pessoas: PessoaEquipe[];
  vezesNoMes: Map<string, number>;
  indisponiveis?: Set<string>;
}) {
  const grupos = agruparPorFuncao(escala);
  const jaEscalados = Object.fromEntries(grupos.map((g) => [g.funcao, g.itens.map((i) => i.pessoaId)]));
  const funcoesNoCulto = new Map<string, string[]>();
  for (const i of escala) funcoesNoCulto.set(i.pessoaId, [...(funcoesNoCulto.get(i.pessoaId) ?? []), rotuloFuncao(i.funcao)]);
  const rotulo = (p: PessoaEquipe) => rotuloPessoa(p, vezesNoMes.get(p.id) ?? 0, funcoesNoCulto.get(p.id));
  const naoPodem = pessoas.filter((p) => indisponiveis.has(p.id));
  return (
    <section id="escala" className="flex flex-col gap-2">
      <h2 className="text-sm font-medium uppercase tracking-wide text-slate-500">Escala</h2>
      {grupos.length === 0 && !montar && (
        <p className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-600">A escala deste culto ainda não foi montada.</p>
      )}
      {grupos.length === 0 && montar && (
        <p className="text-sm text-slate-600">Adicione só as funções que vão ter neste culto, uma pessoa por vez.</p>
      )}
      {grupos.length > 0 && (
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {grupos.map(({ funcao: f, itens }) => {
            const livres = pessoas.filter((p) => !itens.some((i) => i.pessoaId === p.id) && !indisponiveis.has(p.id));
            const { daFuncao, outras } = sugerirParaFuncao(livres, f, vezesNoMes);
            const bloqueados = naoPodem.filter((p) => !itens.some((i) => i.pessoaId === p.id));
            return (
              <li key={f} className="flex min-w-0 flex-col gap-3 px-4 py-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium">{rotuloFuncao(f)}</span>
                  {montar && (
                    <form action={removerFuncao.bind(null, igreja, cultoId, f)}>
                      <button aria-label={`Tirar ${rotuloFuncao(f)} deste culto`} title="Tirar a função deste culto" className="flex h-9 w-9 items-center justify-center rounded-full text-lg text-slate-400 hover:bg-red-50 hover:text-red-600">
                        ×
                      </button>
                    </form>
                  )}
                </div>
                {itens.map((i) => {
                  const responde = podeResponder && (i.minha || montar);
                  return (
                    <div key={i.id} className="flex min-w-0 flex-col gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className={`min-w-0 flex-1 truncate ${i.minha ? "font-semibold text-indigo-800" : ""}`}>{i.nome}</span>
                        {i.indisponivel && i.status !== "recusado" && (
                          <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">marcou que não pode</span>
                        )}
                        <Situacao status={i.status} />
                      </div>
                      {(responde || montar) && (
                        <div className="flex flex-wrap gap-1">
                          {responde && <Resposta igreja={igreja} item={i} />}
                          {montar && (
                            <form action={removerDaEscala.bind(null, igreja, cultoId, i.id)} className="ml-auto">
                              <button className={`${botao} border-red-200 text-red-700`} aria-label={`Tirar ${i.nome} de ${rotuloFuncao(f)}`}>Tirar</button>
                            </form>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
                {montar && daFuncao.length + outras.length + bloqueados.length > 0 && (
                  <form action={adicionarNaEscala.bind(null, igreja, cultoId)} className="flex min-w-0 gap-2">
                    <input type="hidden" name="funcao" value={f} />
                    <select name="pessoa" required aria-label={`Mais uma pessoa em ${rotuloFuncao(f)}`} defaultValue="" className="min-h-10 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2 text-sm">
                      <option value="" disabled>+ Mais uma pessoa em {rotuloFuncao(f)}</option>
                      {daFuncao.length > 0 && (
                        <optgroup label={`Fazem ${rotuloFuncao(f)}`}>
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
                    <button className={botao}>Escalar</button>
                  </form>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {montar && (
        <AdicionarFuncao
          acao={adicionarNaEscala.bind(null, igreja, cultoId)}
          pessoas={pessoas}
          vezesNoMes={Object.fromEntries(vezesNoMes)}
          jaEscalados={jaEscalados}
          indisponiveis={[...indisponiveis]}
          funcoesNoCulto={Object.fromEntries(funcoesNoCulto)}
        />
      )}
    </section>
  );
}

/**
 * O que a pessoa faz. Recolhido mostra só o resumo; "Editar" abre os chips.
 * Abre sozinho quando ainda não há nada marcado.
 */
export function FuncoesDaPessoa({ igreja, pessoa, titulo }: { igreja: string; pessoa: PessoaEquipe; titulo?: string }) {
  const resumo = pessoa.funcoes.length ? pessoa.funcoes.map(rotuloFuncao).join(", ") : "Nada marcado ainda";
  return (
    <details open={pessoa.funcoes.length === 0} className="group rounded-xl border border-slate-200 bg-white p-3">
      <summary className="flex cursor-pointer list-none items-center gap-2">
        <span className="min-w-0 flex-1">
          {titulo && <span className="block font-medium">{titulo}</span>}
          <span className={`block text-sm ${pessoa.funcoes.length ? "text-slate-700" : "text-slate-500"}`}>{resumo}</span>
        </span>
        <span className="shrink-0 rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-indigo-700 group-open:hidden">Editar</span>
      </summary>
      <form action={salvarFuncoes.bind(null, igreja, pessoa.id, pessoa.nome)} className="mt-3 flex flex-col gap-3">
        <ChipsFuncoes marcadas={pessoa.funcoes} />
        <button className="flex min-h-10 items-center justify-center self-start rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white">Salvar</button>
      </form>
    </details>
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
            {rotuloFuncao(f)}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
