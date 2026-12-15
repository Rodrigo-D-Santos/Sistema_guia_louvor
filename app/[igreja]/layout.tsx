import { Abas } from "@/app/_ui/abas";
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
    <>
      <Abas igreja={ctx.igrejaSlug} nome={ctx.igrejaNome} />
      {/* Espaço para a barra inferior no celular não cobrir o fim da página. */}
      <div className="pb-24 sm:pb-8">{children}</div>
    </>
  );
}
