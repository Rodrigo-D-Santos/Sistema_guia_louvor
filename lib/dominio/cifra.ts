// Cifra tradicional (acordes sobre a letra), colada pela equipe. Função pura, só exibição:
// o texto salvo nunca é reescrito.
//
// Uma linha é "de acordes" quando todas as palavras dela parecem acordes (C, F#m7, Bb/D,
// G7(9), D4, A2...). Linhas de letra nunca são mexidas, mesmo que tenham "A" ou "E" soltos.

import { interpretarTom } from "./tom";

const SUSTENIDOS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const BEMOIS = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
const PC: Record<string, number> = {
  C: 0, "C#": 1, Db: 1, D: 2, "D#": 3, Eb: 3, E: 4, Fb: 4, "E#": 5, F: 5, "F#": 6, Gb: 6,
  G: 7, "G#": 8, Ab: 8, A: 9, "A#": 10, Bb: 10, B: 11, Cb: 11, "B#": 0,
};
// Tons que se escrevem com bemóis (maiores e relativos menores).
const TONS_BEMOL = new Set([5, 10, 3, 8, 1, 6]); // F, Bb, Eb, Ab, Db, Gb

const ACORDE = /^([A-G](?:#|b)?)((?:m(?!aj)|maj|M|dim|º|°|aug|\+|sus)?[0-9()+\-#b/º°M]*?)(?:\/([A-G](?:#|b)?))?$/;

export function ehAcorde(palavra: string): boolean {
  return ACORDE.test(palavra);
}

export function ehLinhaDeAcordes(linha: string): boolean {
  const palavras = linha.trim().split(/\s+/).filter((p) => p && !/^[|\-–()x\d]+$/i.test(p));
  return palavras.length > 0 && palavras.every(ehAcorde);
}

function transporNota(nota: string, semitons: number, bemol: boolean): string {
  const pc = (PC[nota] + semitons + 120) % 12;
  return (bemol ? BEMOIS : SUSTENIDOS)[pc];
}

export function transporAcorde(acorde: string, semitons: number, bemol: boolean): string {
  const m = ACORDE.exec(acorde);
  if (!m) return acorde;
  const [, raiz, resto, baixo] = m;
  return transporNota(raiz, semitons, bemol) + resto + (baixo ? "/" + transporNota(baixo, semitons, bemol) : "");
}

/** Semitons de um tom para outro (o modo menor/maior não muda a conta). */
export function distancia(de: string, para: string): number | null {
  const a = interpretarTom(de);
  const b = interpretarTom(para);
  if (!a || !b) return null;
  return (PC[b.tonica + b.acidente] - PC[a.tonica + a.acidente] + 12) % 12;
}

/**
 * Transpõe as linhas de acordes de uma cifra de `de` para `para`. Mantém o alinhamento
 * com a letra: cada acorde continua começando na mesma coluna sempre que cabe.
 */
export function transporCifra(texto: string, de: string, para: string): string {
  const semitons = distancia(de, para);
  const alvo = interpretarTom(para);
  if (semitons === null || !alvo || semitons === 0) return texto;
  const pcAlvo = PC[alvo.tonica + alvo.acidente];
  // Em tom menor, a armadura é a do relativo maior (Dm usa bemóis como F).
  const bemol = alvo.acidente === "b" || TONS_BEMOL.has(alvo.menor ? (pcAlvo + 3) % 12 : pcAlvo);
  return texto
    .split("\n")
    .map((linha) => {
      if (!ehLinhaDeAcordes(linha)) return linha;
      let saida = "";
      for (const m of linha.matchAll(/(\s*)(\S+)/g)) {
        const [, espacos, palavra] = m;
        const novo = ehAcorde(palavra) ? transporAcorde(palavra, semitons, bemol) : palavra;
        // Compensa a diferença de tamanho no espaço seguinte para não desalinhar.
        const coluna = (m.index ?? 0) + espacos.length;
        const falta = coluna - saida.length;
        saida += " ".repeat(Math.max(falta, saida.length > 0 ? 1 : 0)) + novo;
      }
      return saida;
    })
    .join("\n");
}
