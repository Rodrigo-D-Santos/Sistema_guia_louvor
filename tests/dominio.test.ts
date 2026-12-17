import { describe, expect, it } from "vitest";
import { validarNovaMusica } from "../lib/dominio/musica";
import { exigirPermissao, pode, SemPermissao } from "../lib/dominio/permissoes";
import { interpretarTom } from "../lib/dominio/tom";

describe("tom", () => {
  it("preserva a grafia escolhida (C# continua C#, Db continua Db)", () => {
    expect(interpretarTom("C#")?.texto).toBe("C#");
    expect(interpretarTom("Db")?.texto).toBe("Db");
  });

  it("aceita menor e normaliza só maiúscula e espaços", () => {
    expect(interpretarTom(" f#m ")).toEqual({ tonica: "F", acidente: "#", menor: true, texto: "F#m" });
  });

  it("recusa o que não é tom, sem tentar adivinhar", () => {
    for (const invalido of ["H", "6", "C##", "Do", "", "Cmaj7"]) expect(interpretarTom(invalido)).toBeNull();
  });
});

describe("música nova", () => {
  it("campos opcionais vazios viram nulo", () => {
    expect(validarNovaMusica({ titulo: "  Grande é o Senhor ", artista: "", tomOriginal: "", bpm: "" })).toEqual({
      titulo: "Grande é o Senhor",
      artista: null,
      tomOriginal: null,
      bpm: null,
    });
  });

  it("converte BPM digitado e valida faixa", () => {
    expect(validarNovaMusica({ titulo: "X", bpm: "72" }).bpm).toBe(72);
    expect(() => validarNovaMusica({ titulo: "X", bpm: "5" })).toThrow();
  });

  it("recusa título vazio e tom inválido", () => {
    expect(() => validarNovaMusica({ titulo: "   " })).toThrow();
    expect(() => validarNovaMusica({ titulo: "X", tomOriginal: "H" })).toThrow(/Tom inválido/);
  });
});

describe("permissões por papel", () => {
  it("músico edita repertório, cantor não", () => {
    expect(pode("musico", "editar_repertorio")).toBe(true);
    expect(pode("cantor", "editar_repertorio")).toBe(false);
  });

  it("todos que tocam ou cantam podem ajustar o tom de um item", () => {
    for (const papel of ["administrador", "lider", "musico", "cantor"] as const) {
      expect(pode(papel, "editar_tom_item")).toBe(true);
    }
    expect(pode("leitor", "editar_tom_item")).toBe(false);
  });

  it("só administrador administra", () => {
    expect(pode("administrador", "administrar")).toBe(true);
    expect(pode("lider", "administrar")).toBe(false);
    expect(() => exigirPermissao("lider", "administrar")).toThrow(SemPermissao);
  });
});
