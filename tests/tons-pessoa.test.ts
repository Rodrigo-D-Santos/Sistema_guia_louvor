import { describe, expect, it } from "vitest";
import { resumirTons, sugerirTom } from "../lib/dominio/tons-pessoa";

describe("tons por pessoa (funções puras)", () => {
  const vezes = [
    { tom: "D", data: "2026-10-01", culto: "A" },
    { tom: "E", data: "2026-12-01", culto: "C" },
    { tom: "E", data: "2026-11-01", culto: "B" },
  ];

  it("ordena o histórico do mais recente e conta a frequência", () => {
    const r = resumirTons(null, null, vezes);
    expect(r.historico.map((v) => v.data)).toEqual(["2026-12-01", "2026-11-01", "2026-10-01"]);
    expect(r.frequencia).toEqual([{ tom: "E", vezes: 2 }, { tom: "D", vezes: 1 }]);
  });

  it("sugere o habitual; sem ele, o da última vez; sem nada, nenhum", () => {
    expect(sugerirTom(resumirTons("C", null, vezes))).toBe("C");
    expect(sugerirTom(resumirTons(null, null, vezes))).toBe("E");
    expect(sugerirTom(resumirTons(null, null, []))).toBeNull();
    expect(sugerirTom(undefined)).toBeNull();
  });
});
