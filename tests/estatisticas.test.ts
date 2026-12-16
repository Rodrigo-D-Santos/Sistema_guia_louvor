import { describe, expect, it } from "vitest";
import { contarPor, esquecidas, inicioDoPeriodo, maisTocadas, mesesAntes, prontasParaEstrear, type MusicaResumo } from "../lib/dominio/estatisticas";

const m = (id: string, situacao: MusicaResumo["situacao"] = "tirada"): MusicaResumo => ({ id, titulo: id.toUpperCase(), artista: null, clima: null, situacao });

describe("sugestões e números", () => {
  it("volta meses no calendário sem passar do fim do mês", () => {
    expect(mesesAntes("2026-12-16", 3)).toBe("2026-09-16");
    expect(mesesAntes("2026-05-31", 3)).toBe("2026-02-28");
    expect(inicioDoPeriodo("lixo", "2026-12-16")).toEqual({ valor: "6", desde: "2026-06-16" });
    expect(inicioDoPeriodo("tudo", "2026-12-16").desde).toBe("1900-01-01");
  });

  it("ordena as mais tocadas e acha as esquecidas e as prontas para estrear", () => {
    const musicas = [m("a"), m("b"), m("c"), m("d", "revisada"), m("e", "nao_tirada")];
    expect(maisTocadas(musicas, new Map([["a", 2], ["b", 5], ["c", 2]])).map((x) => [x.musica.id, x.vezes])).toEqual([["b", 5], ["a", 2], ["c", 2]]);
    const uso = new Map([
      ["a", { vezes: 4, ultima: "2026-05-01" }],
      ["b", { vezes: 6, ultima: "2026-12-01" }],
      ["c", { vezes: 1, ultima: "2026-01-01" }],
    ]);
    expect(esquecidas(musicas, uso, "2026-12-16").map((x) => x.musica.id)).toEqual(["a"]);
    expect(prontasParaEstrear(musicas, uso).map((x) => x.id)).toEqual(["d"]);
    expect(contarPor(musicas, (x) => x.situacao, ["nao_tirada", "tirada", "revisada"] as const)).toEqual([
      { chave: "nao_tirada", total: 1 }, { chave: "tirada", total: 3 }, { chave: "revisada", total: 1 },
    ]);
  });
});
