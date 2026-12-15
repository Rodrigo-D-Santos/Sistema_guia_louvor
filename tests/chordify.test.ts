import { describe, expect, it } from "vitest";
import { enderecoPlayerChordify } from "../lib/dominio/chordify";

const exemplo = "https://chordify.net/embed/uma-cifra";

describe("player do Chordify", () => {
  it("usa o src oficial e ignora atributos, parâmetros e fragmentos colados", () => {
    expect(enderecoPlayerChordify(exemplo)).toBe(exemplo);
    expect(enderecoPlayerChordify(`<iframe width="600" src="${exemplo}?origin=x#frag" allowfullscreen></iframe>`)).toBe(exemplo);
  });

  it.each([
    "http://chordify.net/embed/uma-cifra",
    "https://chordify.net.evil.example/embed/uma-cifra",
    "https://chordify.net@evil.example/embed/uma-cifra",
    "https://user@chordify.net/embed/uma-cifra",
    "https://chordify.net/chords/uma-cifra",
    "https://chordify.net/embed/a%2fb",
    '<iframe data-src="https://chordify.net/embed/uma-cifra"></iframe>',
    '<iframe src="https://chordify.net/embed/uma-cifra"></iframe><script></script>',
  ])("rejeita fontes fora do player oficial: %s", (entrada) => {
    expect(enderecoPlayerChordify(entrada)).toBeNull();
  });
});
