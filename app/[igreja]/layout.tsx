import { Abas } from "@/app/_ui/abas";
import { ManterSessao } from "@/app/_ui/manter-sessao";
import { exigirContexto } from "@/lib/servidor";

export default async function LayoutIgreja({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ igreja: string }>;
}) {
  const { igreja } = await params;
  const ctx = await exigirContexto(igreja);
  return (
    <div className="[&:has([data-modo-palco])>.navegacao-igreja]:hidden">
      <ManterSessao />
      <div className="contents navegacao-igreja"><Abas igreja={ctx.igrejaSlug} nome={ctx.igrejaNome} /></div>
      {/* Espaço para a barra inferior no celular não cobrir o fim da página. */}
      <div className="pb-24 sm:pb-8 has-[[data-modo-palco]]:pb-0">{children}</div>
    </div>
  );
}
