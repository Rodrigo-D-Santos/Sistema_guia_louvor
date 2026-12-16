/** Nome na lista de escolha: quantas vezes já serve no mês e o que já faz neste culto. */
export function rotuloPessoa(p: { nome: string }, vezes: number, noCulto?: string[]) {
  const extras = [vezes > 0 ? `${vezes}× no mês` : null, noCulto?.length ? `já em ${noCulto.join(", ")}` : null].filter(Boolean);
  return extras.length ? `${p.nome} (${extras.join(" · ")})` : p.nome;
}
