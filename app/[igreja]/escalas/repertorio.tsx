import Link from "next/link";
import type { CultoComEscala } from "@/lib/db/escalas";
import { linkWhatsapp } from "@/lib/dominio/ciclo-culto";
import { formatarData, OCASIOES } from "@/lib/dominio/datas";
import { caminhoEscolherMusicas, lideresDoCulto, MUSICAS_MINIMAS, textoLembreteWhatsapp } from "@/lib/dominio/lembrete";
import { abrirDomingos } from "./acoes";

// Preparação de cada culto na escala do mês: tem líder? o líder já escolheu as músicas?

export function SituacaoRepertorio({
  culto,
  hoje,
  igreja,
  endereco,
  equipe,
  montar,
}: {
  culto: CultoComEscala;
  hoje: string;
  igreja: string;
  endereco: string;
  equipe: { id: string; nome: string }[];
  montar: boolean;
}) {
  const lideres = lideresDoCulto(culto.escala, culto.responsavelId);
  const pronto = culto.musicas >= MUSICAS_MINIMAS;
  const caminho = caminhoEscolherMusicas(igreja, culto.id);
  if (lideres.length === 0 && !pronto) {
    return montar ? <p className="text-xs text-amber-700">Falta o líder do time: ninguém vai receber o lembrete das músicas.</p> : null;
  }
  if (pronto) return <p className="text-xs text-emerald-700">✓ {culto.musicas} músicas escolhidas</p>;
  const nomes = lideres.map((id) => (culto.escala.find((e) => e.pessoaId === id) ?? equipe.find((p) => p.id === id))?.nome).filter(Boolean);
  const lembrado = culto.lembradoEm?.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit" });
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
      <span>
        {culto.musicas} de {MUSICAS_MINIMAS} músicas{lembrado ? ` · líder lembrado em ${lembrado}` : ""}
      </span>
      {montar && nomes.length > 0 && (
        <a
          href={linkWhatsapp(textoLembreteWhatsapp({ nome: culto.nome, data: culto.data, musicas: culto.musicas, hoje, lider: nomes.join(" e "), link: `${endereco}${caminho}` }))}
          target="_blank"
          rel="noreferrer"
          className="flex min-h-9 items-center rounded-lg border border-emerald-300 px-3 text-emerald-800"
        >
          Lembrar no WhatsApp
        </a>
      )}
      {culto.escala.some((e) => e.minha && lideres.includes(e.pessoaId)) && (
        <Link href={caminho} className="flex min-h-9 items-center rounded-lg bg-indigo-600 px-3 font-medium text-white">
          Escolher músicas
        </Link>
      )}
    </div>
  );
}

/** Primeiro passo da escala: abrir de uma vez os domingos do mês, cada um com a sua ocasião. */
export function DomingosDoMes({ igreja, domingos, mes, aberto }: { igreja: string; domingos: string[]; mes: string; aberto: boolean }) {
  return (
    <details open={aberto} className="rounded-2xl border border-dashed border-indigo-300 bg-white p-4">
      <summary className="cursor-pointer font-medium text-indigo-800">
        + Abrir os domingos de {mes} ({domingos.length})
      </summary>
      <p className="my-2 text-sm text-slate-600">Depois é só montar a escala de cada um. O líder do time é lembrado de escolher as músicas a partir de 3 semanas antes.</p>
      <form action={abrirDomingos.bind(null, igreja)} className="flex flex-col gap-2">
        {domingos.map((d) => (
          <div key={d} className="flex min-w-0 items-center gap-2 text-sm">
            <label className="flex min-h-10 shrink-0 items-center gap-2">
              <input type="checkbox" name="data" value={d} defaultChecked className="h-5 w-5 accent-indigo-600" />
              {formatarData(d).slice(0, -5)}
            </label>
            <select name={`ocasiao:${d}`} defaultValue="" aria-label={`Ocasião de ${formatarData(d)}`} className="min-h-10 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2">
              <option value="">Culto normal</option>
              {OCASIOES.map((o) => <option key={o}>{o}</option>)}
            </select>
          </div>
        ))}
        <button className="flex min-h-11 items-center justify-center self-start rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white">Abrir cultos</button>
      </form>
    </details>
  );
}
