import { describe, expect, it } from "vitest";
import { lerPosicao, textoPosicao } from "../lib/dominio/palco";

const ids = ["a", "b", "c", "d"];

describe("posição do modo palco guardada no aparelho", () => {
  it("volta para a música em que estava depois de a página recarregar", () => {
    expect(lerPosicao(ids, textoPosicao("c", 2))).toBe(2);
  });

  it("segue a mesma música quando a ordem do culto muda", () => {
    expect(lerPosicao(["c", "a", "b", "d"], textoPosicao("c", 2))).toBe(0);
  });

  it("usa a posição numérica se a música saiu do culto, sem passar do fim", () => {
    expect(lerPosicao(ids, textoPosicao("x", 3))).toBe(3);
    expect(lerPosicao(["a", "b"], textoPosicao("x", 3))).toBe(1);
  });

  it("começa na primeira quando não há nada guardado ou o valor é inválido", () => {
    expect(lerPosicao(ids, null)).toBe(0);
    expect(lerPosicao(ids, "lixo")).toBe(0);
    expect(lerPosicao(ids, JSON.stringify({ id: 5, indice: "x" }))).toBe(0);
    expect(lerPosicao([], textoPosicao("a", 0))).toBe(0);
  });
});
