import { describe, expect, it } from "vitest";
import { agruparPorFuncao, indisponiveisEm, listaDeFuncoes, mesDaEscala, periodoIndisponivel, quemServe, rotuloFuncao, sugerirParaFuncao } from "../lib/dominio/escala";

describe("escala (regras puras)", () => {
  it("valida funções, tira repetidas e ordena como a escala", () => {
    expect(listaDeFuncoes.parse(["Baixo", "Vocal", "Baixo"])).toEqual(["Vocal", "Baixo"]);
    expect(() => listaDeFuncoes.parse(["Gaita"])).toThrow();
  });

  it("mostra Ministro como Líder do time sem mudar o valor gravado", () => {
    expect(rotuloFuncao("Ministro")).toBe("Líder do time");
    expect(rotuloFuncao("Vocal")).toBe("Vocal");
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

  it("calcula o mês da visão geral e os vizinhos", () => {
    expect(mesDaEscala("2026-12", "2026-05-10")).toMatchObject({ desde: "2026-12-01", ate: "2026-12-31", anterior: "2026-11", proximo: "2027-01", rotulo: "dezembro de 2026" });
    expect(mesDaEscala("lixo", "2027-02-10")).toMatchObject({ mes: "2027-02", ate: "2027-02-28" });
  });

  it("resume quem serve no mês, mais escalados primeiro", () => {
    const r = quemServe([
      { data: "2027-01-03", escala: [{ pessoaId: "a", nome: "Ana", funcao: "Vocal", status: "pendente" as const }] },
      { data: "2027-01-10", escala: [
        { pessoaId: "b", nome: "Bia", funcao: "Baixo", status: "confirmado" as const },
        { pessoaId: "a", nome: "Ana", funcao: "Ministro", status: "pendente" as const },
      ] },
    ]);
    expect(r.map((p) => [p.nome, p.vezes.length])).toEqual([["Ana", 2], ["Bia", 1]]);
  });

  it("valida o período em que a pessoa não pode e acha quem não pode num dia", () => {
    expect(periodoIndisponivel.parse({ inicio: "2027-01-02", fim: "2027-01-02", motivo: "" }).motivo).toBeNull();
    expect(periodoIndisponivel.safeParse({ inicio: "2027-01-05", fim: "2027-01-02", motivo: null }).success).toBe(false);
    expect(periodoIndisponivel.safeParse({ inicio: "2027-01-01", fim: "2028-06-01", motivo: null }).success).toBe(false);
    const lista = [{ pessoaId: "a", inicio: "2027-01-01", fim: "2027-01-10" }, { pessoaId: "b", inicio: "2027-01-12", fim: "2027-01-12" }];
    expect([...indisponiveisEm(lista, "2027-01-10")]).toEqual(["a"]);
    expect([...indisponiveisEm(lista, "2027-01-11")]).toEqual([]);
  });
});
