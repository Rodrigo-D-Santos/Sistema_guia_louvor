import Link from "next/link";
import { itensPrincipais, listarCultos } from "@/lib/db/cultos";
import { exigirContexto, obterDb } from "@/lib/servidor";
import { formatarData, proximoDomingo } from "@/lib/dominio/datas";
import { pode } from "@/lib/dominio/permissoes";
import { FormularioCulto } from "./formularios";

export const dynamic = "force-dynamic";

export default async function Cultos({ params }: { params: Promise<{ igreja: string }> }) {
  const { igreja } = await params;
  const ctx = await exigirContexto(igreja);
  const lista = await listarCultos(obterDb(), ctx);

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-6 py-10">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">Cultos</h1>
        <p className="text-sm text-slate-500">
          {lista.length} {lista.length === 1 ? "culto registrado" : "cultos registrados"}, do mais recente ao mais antigo
        </p>
      </header>

      {pode(ctx.papel, "montar_culto") && <FormularioCulto igreja={ctx.igrejaSlug} dataSugerida={proximoDomingo()} />}

      <ul className="flex flex-col gap-3">
        {lista.map((c) => {
          const itens = itensPrincipais(c.itens);
          return (
            <li key={c.id}>
              <Link
                href={`/${ctx.igrejaSlug}/cultos/${c.id}`}
                className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-white p-4 hover:border-slate-400"
              >
                <div className="flex items-baseline justify-between gap-4">
                  <p className="font-medium">{c.nome}</p>
                  <p className="shrink-0 text-sm text-slate-500">{formatarData(c.data)}</p>
                </div>
                {itens.length > 0 ? (
                  <p className="text-sm text-slate-600">{itens.map((i) => i.tituloRegistrado).join(" · ")}</p>
                ) : (
                  <p className="text-sm text-slate-400">Sem músicas registradas</p>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
      {lista.length === 0 && <p className="text-slate-500">Nenhum culto registrado ainda.</p>}
    </main>
  );
}
