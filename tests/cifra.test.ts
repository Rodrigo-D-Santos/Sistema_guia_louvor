import { describe, expect, it } from "vitest";
import { distancia, ehLinhaDeAcordes, transporAcorde, transporCifra } from "../lib/dominio/cifra";

describe("cifra tradicional", () => {
  it("reconhece linhas de acordes e não mexe na letra", () => {
    expect(ehLinhaDeAcordes("G        D/F#     Em7   C9")).toBe(true);
    expect(ehLinhaDeAcordes("  A2  E/G#  F#m7(11)  D7M")).toBe(true);
    expect(ehLinhaDeAcordes("A Ele a glória")).toBe(false);
    expect(ehLinhaDeAcordes("Em Teu nome")).toBe(false);
    expect(ehLinhaDeAcordes("")).toBe(false);
  });

  it("transpõe acordes com sufixos e baixo", () => {
    expect(transporAcorde("D/F#", 2, false)).toBe("E/G#");
    expect(transporAcorde("F#m7(11)", 1, false)).toBe("Gm7(11)");
    expect(transporAcorde("Bb7M", 2, false)).toBe("C7M");
    expect(transporAcorde("G4", 3, true)).toBe("Bb4");
    expect(distancia("G", "A")).toBe(2);
    expect(distancia("Em", "F#m")).toBe(2);
  });

  it("transpõe a cifra inteira mantendo o alinhamento e usando bemóis em tons com bemol", () => {
    const cifra = "G       D/F#    Em\nPra onde iremos nós\nC   G\nSó Tu tens";
    expect(transporCifra(cifra, "G", "A")).toBe("A       E/G#    F#m\nPra onde iremos nós\nD   A\nSó Tu tens");
    expect(transporCifra("G  C  D", "G", "F")).toBe("F  Bb C");
    expect(transporCifra("Em  C", "Em", "Dm")).toBe("Dm  Bb");
    expect(transporCifra(cifra, "G", "G")).toBe(cifra);
    expect(transporCifra(cifra, "G", "?")).toBe(cifra);
  });
});
