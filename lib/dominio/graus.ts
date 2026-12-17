// Conversão de graus em acordes (ADR-0005), só para exibição: o texto salvo
// nunca é reescrito. Função pura, sem banco.
//
// Leitura da escrita do Rodrigo (inventário de 2026-12):
// - Só linhas que começam com "|" são interpretadas, como "| 1 - 5/3 | 6 - 4 |(2x)".
//   Outras linhas ("Frase (2 - 3 - 2...)", "na pressão") aparecem como estão.
// - Grau sem letra segue a escala maior do tom: 1, 4 e 5 maiores; 2, 3 e 6 menores; 7 diminuto.
//   Com acidente (b7, b6, b3, #4) o acorde é maior, salvo sufixo.
// - Sufixos: M (maior), m (menor), º/dim (diminuto), M7 (7M), 7 ou [7] (sétima).
//   Outros sufixos (alt, dom) são mantidos como escritos.
// - "/n" é o baixo. "(n)" colado ao grau (6(1)) é mantido como escrito.
// - "(2x)", "(3)" e números soltos entre parênteses não são acordes.

import { interpretarTom } from "./tom";

const LETRAS = ["C", "D", "E", "F", "G", "A", "B"] as const;
const PC_LETRA = [0, 2, 4, 5, 7, 9, 11];
const ESCALA_MAIOR = [0, 2, 4, 5, 7, 9, 11];
// Qualidade diatônica padrão de cada grau da escala maior.
const QUALIDADE_PADRAO = ["", "m", "m", "", "", "m", "º"];

export type Segmento =
  | { tipo: "texto"; texto: string }
  | { tipo: "grau"; texto: string; acorde: string };

/** Tons oferecidos para transposição, com a grafia mais usada. */
export const TONS_MAIORES = ["C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"] as const;

const ENARMONICO_SIMPLES: Record<string, string> = { Cb: "B", Fb: "E", "E#": "F", "B#": "C" };

function grafarNota(letraIdx: number, pc: number): string {
  const letra = LETRAS[((letraIdx % 7) + 7) % 7];
  let dif = (pc - PC_LETRA[LETRAS.indexOf(letra)] + 12) % 12;
  if (dif > 6) dif -= 12;
  if (Math.abs(dif) > 1) {
    // Acidente duplo: usa a grafia simples mais comum.
    const simples = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
    return simples[pc];
  }
  const nota = letra + (dif === 1 ? "#" : dif === -1 ? "b" : "");
  return ENARMONICO_SIMPLES[nota] ?? nota;
}

type Base = { letraIdx: number; pc: number };

function baseDoTom(tom: string): Base | null {
  const t = interpretarTom(tom);
  if (!t) return null;
  const letraIdx = LETRAS.indexOf(t.tonica as (typeof LETRAS)[number]);
  const pc = (PC_LETRA[letraIdx] + (t.acidente === "#" ? 1 : t.acidente === "b" ? -1 : 0) + 12) % 12;
  return { letraIdx, pc };
}

function notaDoGrau(base: Base, acidente: string, grau: number): string {
  const desloc = acidente === "#" ? 1 : acidente === "b" ? -1 : 0;
  const pc = (base.pc + ESCALA_MAIOR[grau - 1] + desloc + 12) % 12;
  return grafarNota(base.letraIdx + grau - 1, pc);
}

// Baixo: "/3" (ou "/♭3") é a terça do próprio acorde, a inversão ("5/3" em C = G/B,
// "1/3" = C/E). Os demais números são graus do tom ("4/5" = F/G, "4/1" = F/C).
// Leitura deduzida das progressões do inventário; a confirmar com o Rodrigo.
function baixo(base: Base, acidRaiz: string, grauRaiz: number, suf: string, acid: string, grau: number): string {
  if (grau !== 3) return notaDoGrau(base, acid, grau);
  const raiz = (base.pc + ESCALA_MAIOR[grauRaiz - 1] + (acidRaiz === "#" ? 1 : acidRaiz === "b" ? -1 : 0) + 12) % 12;
  const menor = acid === "b" || suf.startsWith("m") || suf.startsWith("º");
  const pc = (raiz + (menor ? 3 : 4)) % 12;
  return grafarNota(base.letraIdx + grauRaiz - 1 + 2, pc);
}

function sufixo(grau: number, acidente: string, qualidade: string): string {
  switch (qualidade) {
    case "":
      return acidente ? "" : QUALIDADE_PADRAO[grau - 1];
    case "M":
      return "";
    case "m":
      return "m";
    case "º":
    case "dim":
      return "º";
    case "M7":
      return "7M";
    case "m7":
      return "m7";
    case "7":
    case "[7]":
      return (acidente ? "" : QUALIDADE_PADRAO[grau - 1] === "m" ? "m" : "") + "7";
    case "M[7]":
      return "7";
    default:
      return qualidade;
  }
}

// Grau: acidente opcional, 1-7, qualidade opcional, baixo opcional, "(n)" opcional.
const GRAU =
  /(^|[\s|(\-])([#b♭]?)([1-7])(M7|m7|M\[7\]|\[7\]|M|m|º|dim|alt|dom|7)?(?:\/([#b♭]?)([1-7]))?(\(\d\))?(?=$|[\s|)\-(])/g;

/** Divide uma linha em texto e graus, com o acorde de cada grau no tom pedido. */
export function segmentarLinha(linha: string, tom: string): Segmento[] {
  const base = baseDoTom(tom);
  if (!base || !linha.trimStart().startsWith("|")) return [{ tipo: "texto", texto: linha }];

  const segmentos: Segmento[] = [];
  let ultimo = 0;
  const adicionarTexto = (texto: string) => {
    if (!texto) return;
    const anterior = segmentos[segmentos.length - 1];
    if (anterior?.tipo === "texto") anterior.texto += texto;
    else segmentos.push({ tipo: "texto", texto });
  };

  GRAU.lastIndex = 0;
  for (let m = GRAU.exec(linha); m; m = GRAU.exec(linha)) {
    const [inteiro, antes, acid, grauTxt, qualidade = "", acidBaixo, grauBaixo, anotacao = ""] = m;
    const inicio = m.index + antes.length;
    const fim = m.index + inteiro.length;
    // "(3)" solto, só um número entre parênteses, não é acorde. "(2-5)" e "(b5alt)" são.
    if (antes === "(" && linha[fim] === ")" && !acid && !qualidade && !grauBaixo && !anotacao) continue;
    // "1(b7)": parênteses colados a um grau são anotação desse grau e ficam como escritos.
    if (antes === "(" && linha[fim] === ")" && m.index > 0 && /[0-9A-Za-zº\]]/.test(linha[m.index - 1])) continue;
    const acidente = acid === "♭" ? "b" : acid;
    const grau = Number(grauTxt);
    const suf = sufixo(grau, acidente, qualidade);
    let acorde = notaDoGrau(base, acidente, grau) + suf;
    if (grauBaixo) acorde += "/" + baixo(base, acidente, grau, suf, acidBaixo === "♭" ? "b" : acidBaixo, Number(grauBaixo));
    acorde += anotacao;

    adicionarTexto(linha.slice(ultimo, inicio));
    segmentos.push({ tipo: "grau", texto: linha.slice(inicio, fim), acorde });
    ultimo = fim;
    // Permite graus colados por "-" (4-4-4-1): o separador volta a ser lido.
    GRAU.lastIndex = fim;
  }
  adicionarTexto(linha.slice(ultimo));
  return segmentos;
}

/** A linha inteira com os graus trocados pelos acordes. */
export function converterLinha(linha: string, tom: string): string {
  return segmentarLinha(linha, tom)
    .map((s) => (s.tipo === "grau" ? s.acorde : s.texto))
    .join("");
}

/** Conteúdo de uma parte (várias linhas) convertido. */
export function converterConteudo(conteudo: string, tom: string): string {
  return conteudo
    .split("\n")
    .map((l) => converterLinha(l, tom))
    .join("\n");
}

/** Tons para escolher num culto: os 12 maiores e os 12 menores. */
export const TODOS_OS_TONS = [...TONS_MAIORES, ...TONS_MAIORES.map((t) => `${t}m`)];
