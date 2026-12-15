import { describe, expect, it } from "vitest";
import { agruparPorFuncao, listaDeFuncoes, sugerirParaFuncao } from "../lib/dominio/escala";

describe("escala (regras puras)", () => {
  it("valida funções, tira repetidas e ordena como a escala", () => {
    expect(listaDeFuncoes.parse(["Baixo", "Vocal", "Baixo"])).toEqual(["Vocal", "Baixo"]);
    expect(() => listaDeFuncoes.parse(["Gaita"])).toThrow();
  });

  it("agrupa por função na ordem da escala", () => {
    const grupos = agruparPorFuncao([
      { funcao: "Bateria", nome: "Rui" },
      { funcao: "Vocal", nome: "Lia" },
      { funcao: "Vocal", nome: "Ana" },
    ]);
    expect(grupos.map((g) => [g.funcao, g.itens.map((i) => i.nome)])).toEqual([
      ["Vocal", ["Ana", "Lia"]],
      ["Bateria", ["Rui"]],
    ]);
  });

  it("sugere primeiro quem faz a função e está menos escalado no mês", () => {
    const pessoas = [
      { id: "a", nome: "Ana", funcoes: ["Vocal"] },
      { id: "b", nome: "Bia", funcoes: ["Vocal", "Violão"] },
      { id: "c", nome: "Caio", funcoes: ["Bateria"] },
    ];
    const s = sugerirParaFuncao(pessoas, "Vocal", new Map([["a", 3]]));
    expect(s.daFuncao.map((p) => p.nome)).toEqual(["Bia", "Ana"]);
    expect(s.outras.map((p) => p.nome)).toEqual(["Caio"]);
  });
});
