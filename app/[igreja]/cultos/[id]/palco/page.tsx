import { notFound } from "next/navigation";
import { obterPalco } from "@/lib/db/cultos";
import { distancia, transporCifra } from "@/lib/dominio/cifra";
import { converterConteudo } from "@/lib/dominio/graus";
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
      // Graus como escritos e, ao lado, os acordes no tom do culto (só na exibição, ADR-0005).
      partes: (musica?.partes ?? []).map((p) => ({ ...p, acordes: tom ? converterConteudo(p.conteudo, tom) : null })),
      bpm: musica?.bpm ?? null,
      compasso: musica?.compasso ?? null,
      mapa: musica?.mapa ?? null,
      notasVs: musica?.notasVs ?? null,
      cifra: cifra && tom && origem && podeTranspor ? transporCifra(cifra, origem, tom) : cifra,
      cifraSemTomConfirmado: Boolean(cifra && tom && !podeTranspor),
    };
  });

  return (
    <>
      <AtualizacaoAutomatica segundos={30} />
      <Palco cultoId={id} nome={culto.nome} ordem={ordem} voltar={`/${ctx.igrejaSlug}/cultos/${id}`} />
    </>
  );
}
