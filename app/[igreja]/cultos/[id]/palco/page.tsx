import { notFound } from "next/navigation";
import { obterPalco } from "@/lib/db/cultos";
import { distancia, transporCifra } from "@/lib/dominio/cifra";
import { exigirContexto, obterDb } from "@/lib/servidor";
import { AtualizacaoAutomatica } from "@/app/_ui/offline";
import { Palco } from "./palco";

export const dynamic = "force-dynamic";

export default async function TelaPalco({ params }: { params: Promise<{ igreja: string; id: string }> }) {
  const { igreja, id } = await params;
  const ctx = await exigirContexto(igreja);
  const culto = await obterPalco(obterDb(), ctx, id);
  if (!culto) notFound();

  const ordem = culto.ordem.map(({ musica, ...item }) => {
    const tom = item.tomCombinado ?? musica?.tomOriginal ?? null;
    const origem = musica?.tomCifra ?? musica?.tomOriginal;
    const cifra = musica?.cifra ?? null;
    const podeTranspor = Boolean(tom && origem && distancia(origem, tom) !== null);
    return {
      ...item,
      tom,
      letra: musica?.letra ?? null,
      partes: musica?.partes ?? [],
      cifra: cifra && tom && origem && podeTranspor ? transporCifra(cifra, origem, tom) : cifra,
      cifraSemTomConfirmado: Boolean(cifra && tom && !podeTranspor),
    };
  });

  return (
    <>
      <AtualizacaoAutomatica segundos={30} />
      <Palco nome={culto.nome} ordem={ordem} voltar={`/${ctx.igrejaSlug}/cultos/${id}`} />
    </>
  );
}
