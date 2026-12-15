import { describe, expect, it } from "vitest";
import { converterConteudo, converterLinha, segmentarLinha } from "../lib/dominio/graus";

describe("graus em acordes (ADR-0005)", () => {
  it("segue a escala maior: 1, 4, 5 maiores; 2, 3, 6 menores; 7 diminuto", () => {
    expect(converterLinha("| 1 - 2 - 3 - 4 | 5 - 6 - 7 |", "C")).toBe("| C - Dm - Em - F | G - Am - Bº |");
    expect(converterLinha("| 1 - 5 | 6 - 4 |", "D")).toBe("| D - A | Bm - G |");
  });

  it("grafa notas coerentes com o tom", () => {
    expect(converterLinha("| 1 - 4 - 5 |", "F")).toBe("| F - Bb - C |");
    expect(converterLinha("| 1 - 3 - 7 |", "E")).toBe("| E - G#m - D#º |");
    expect(converterLinha("| 1 - 4 - 6 |", "Db")).toBe("| Db - Gb - Bbm |");
    expect(converterLinha("| 4 |", "Gb")).toBe("| B |");
  });

  it("baixo, empréstimos e sufixos", () => {
    expect(converterLinha("| 1/3 - 5/3 - 4/1 |", "G")).toBe("| G/B - D/F# - C/G |");
    expect(converterLinha("| b7 - b6 - b3 - #4º |", "C")).toBe("| Bb - Ab - Eb - F#º |");
    expect(converterLinha("| 3M - 2M - 4m - 5m |", "C")).toBe("| E - D - Fm - Gm |");
    expect(converterLinha("| 2M7 - 7dim - b6dim |", "C")).toBe("| D7M - Bº - Abº |");
    expect(converterLinha("| 4m/♭3 |", "C")).toBe("| Fm/Ab |");
    expect(converterLinha("| 4/5 - 3M/3 - 2M/3 - 6/3 |", "C")).toBe("| F/G - E/G# - D/F# - Am/C |");
    expect(converterLinha("| 3alt |", "C")).toBe("| Ealt |");
    expect(converterLinha("| 1(b7) - 4 |", "C")).toBe("| C(b7) - F |");
    expect(converterLinha("| 1 - 1/♭7 - 4/3 - 4m/♭3 |", "C")).toBe("| C - C/Bb - F/A - Fm/Ab |");
  });

  it("mantém repetições, números soltos e anotações entre parênteses", () => {
    expect(converterLinha("| 1 - 5/3 | 6 - 4 |(2x)", "C")).toBe("| C - G/B | Am - F |(2x)");
    expect(converterLinha("| 6 - 4 - 1 - 5 | (3)", "C")).toBe("| Am - F - C - G | (3)");
    expect(converterLinha("| 4 - 6(1) | 5 - 3(1) |", "C")).toBe("| F - Am(1) | G - Em(1) |");
    expect(converterLinha("| (2-5) - 4 |", "C")).toBe("| (Dm-G) - F |");
    expect(converterLinha("| 7dim - 6 - (b5alt) 4 |", "C")).toBe("| Bº - Am - (Gbalt) F |");
  });

  it("graus colados por hífen", () => {
    expect(converterLinha("| 1 - 4-4-4-1 |(2x)", "G")).toBe("| G - C-C-C-G |(2x)");
  });

  it("não interpreta linhas que não começam com barra", () => {
    const linha = "Frase (2 - 3 - 2 - 1 - 6 - 1 - 1) - termina | 6 |";
    expect(converterLinha(linha, "C")).toBe(linha);
    expect(converterLinha("na presão", "C")).toBe("na presão");
  });

  it("tom inválido devolve o texto original", () => {
    expect(converterLinha("| 1 - 5 |", "X")).toBe("| 1 - 5 |");
  });

  it("converte várias linhas e preserva quebras", () => {
    expect(converterConteudo("| 1 | 4 |\nfinal (2x)\n| 5 |", "A")).toBe("| A | D |\nfinal (2x)\n| E |");
  });

  it("segmentos guardam o grau original e o acorde, sem perder texto", () => {
    const linha = "| 1 - 5/3 |(2x)";
    const seg = segmentarLinha(linha, "D");
    expect(seg.map((s) => s.texto).join("")).toBe(linha);
    expect(seg.filter((s) => s.tipo === "grau")).toEqual([
      { tipo: "grau", texto: "1", acorde: "D" },
      { tipo: "grau", texto: "5/3", acorde: "A/C#" },
    ]);
  });
});
