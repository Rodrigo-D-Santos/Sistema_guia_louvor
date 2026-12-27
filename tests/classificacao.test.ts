import { describe, expect, it } from "vitest";
import { normalizarNome } from "../lib/dominio/busca";
import { classificar, comClassificacao, foraDoRepertorio, TEMAS, temasPorPalavras } from "../lib/dominio/classificacao";
import { CURADORIA } from "../lib/dominio/curadoria";

const m = (titulo: string, artista: string | null = null, extra = {}) => ({ titulo, artista, clima: null, temas: [], letra: null, bpm: null, ...extra });

describe("catálogo de louvores", () => {
  it("todas as linhas têm título, artista e temas da lista, sem repetição", () => {
    const vistos = new Set<string>();
    for (const c of CURADORIA) {
      expect(c.titulo && c.artista, JSON.stringify(c)).toBeTruthy();
      expect(c.temas.length).toBeGreaterThan(0);
      for (const t of c.temas) expect(TEMAS, `${c.titulo}: ${t}`).toContain(t);
      const chave = `${normalizarNome(c.titulo)}|${normalizarNome(c.artista)}`;
      expect(vistos.has(chave), chave).toBe(false);
      vistos.add(chave);
    }
  });
  it("todo tema tem ao menos duas músicas para explorar", () => {
    for (const t of TEMAS) expect(CURADORIA.filter((c) => c.temas.includes(t)).length, t).toBeGreaterThanOrEqual(2);
  });
});

describe("classificação automática", () => {
  it("o que a equipe marcou prevalece, e a etiqueta livre ganha o tema comum", () => {
    const c = classificar(m("Galileu", "Fernandinho", { clima: "lenta", temas: ["cruz"] }));
    expect(c.ritmo).toBe("lenta");
    expect(c.temas[0]).toBe("cruz");
    expect(c.temas).toContain("salvação");
  });
  it("reconhece pelo catálogo, inclusive ficha sem artista e medley", () => {
    expect(classificar(m("Galileu", "Fernandinho")).ritmo).toBe("animada");
    expect(classificar(m("leão de judá")).temas).toContain("libertação");
    const medley = classificar(m("Ruja o Leão / Que Se Abram Os Céus", null));
    expect(medley.temas).toEqual(expect.arrayContaining(["libertação", "espírito santo"]));
    expect(medley.ritmo).toBeNull(); // uma rápida e outra lenta: não chuta
  });
  it("outra gravação de título longo herda o tema, não o ritmo; título curto não arrisca", () => {
    const c = classificar(m("Nada Além do Sangue", "Outra Banda"));
    expect(c.temas).toContain("ceia");
    expect(c.ritmo).toBeNull();
    expect(classificar(m("Galileu", "Outra Banda")).temas).toEqual([]);
  });
  it("usa título, letra e BPM quando a música é desconhecida", () => {
    expect(temasPorPalavras("Canção da Cura")).toEqual(["cura"]);
    expect(temasPorPalavras("Sem pista", "vem me curar")).toEqual([]);
    expect(temasPorPalavras("Sem pista", "vem curar, vem curar, tua cura")).toEqual(["cura"]);
    expect(classificar(m("Inventada", "X", { bpm: 128 })).ritmo).toBe("animada");
    expect(comClassificacao(m("Inventada", "X"))).toMatchObject({ clima: null, temas: [] });
  });
  it("não oferece como nova uma música que a igreja já tem, nem dentro de um medley", () => {
    const fora = foraDoRepertorio([m("GALILEU"), m("Raridade / Hino da Vitória")]).map((c) => c.titulo);
    expect(fora).not.toContain("Galileu");
    expect(fora).not.toContain("Raridade");
    expect(fora).toContain("Deserto");
  });
});
