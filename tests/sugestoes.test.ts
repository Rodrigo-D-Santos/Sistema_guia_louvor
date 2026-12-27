import { describe, expect, it } from "vitest";
import { POR_LOTE, sugerir, tipoDoCulto, type CultoHistorico, type MusicaSugerivel } from "../lib/dominio/sugestoes";

const mus = (id: string, extra: Partial<MusicaSugerivel> = {}): MusicaSugerivel => ({
  id, titulo: `Canto ${id}`, artista: null, tomOriginal: null, clima: null, temas: [], letra: null, bpm: null, situacao: "tirada", ...extra,
});
const c = (id: string, data: string, musicas: string[], ocasiao: string | null = null): CultoHistorico => ({ id, data, nome: "Culto", ocasiao, musicas });
const alvo = (extra = {}) => ({ id: "alvo", data: "2026-12-27", nome: "Culto de domingo", ocasiao: null, ...extra });
const ids = (r: ReturnType<typeof sugerir>) => r.sugestoes.map((s) => s.musica.id);

describe("tipo do culto", () => {
  const primicias = [c("1", "2026-06-14", [], "Culto de Primícias"), c("2", "2026-09-13", [], "Culto de Primícias")];
  it("lê a ocasião escrita, com ou sem acento", () => {
    expect(tipoDoCulto(alvo({ ocasiao: "Domingo de Ceia" }), [])).toMatchObject({ chave: "ceia", deduzido: false });
    expect(tipoDoCulto(alvo({ nome: "Culto da família" }), [])?.chave).toBe("familia");
  });
  it("sem ocasião, usa o costume da semana do mês só quando ele é claro", () => {
    expect(tipoDoCulto(alvo({ data: "2027-01-10" }), primicias)).toMatchObject({ chave: "primicias", deduzido: true });
    expect(tipoDoCulto(alvo({ data: "2027-01-10" }), primicias.slice(1))).toBeNull();
    expect(tipoDoCulto(alvo({ data: "2027-01-17" }), primicias)).toBeNull();
    expect(tipoDoCulto(alvo({ data: "2027-01-10", ocasiao: "Diaconato" }), primicias)).toBeNull();
  });
});

describe("sugestões para o culto", () => {
  it("mais tocada vem antes; recém-tocada, já escolhida e nunca tocada ficam para trás ou fora", () => {
    const h = [
      c("1", "2026-08-02", ["muito", "pouco"]), c("2", "2026-09-06", ["muito"]), c("3", "2026-10-04", ["muito", "agora"]),
      c("4", "2026-12-20", ["agora"]), c("alvo", "2026-12-27", ["escolhida"]), c("5", "2026-07-05", ["escolhida"]),
    ];
    const r = sugerir(["pouco", "muito", "agora", "escolhida", "nunca"].map((i) => mus(i)), h, { culto: alvo() });
    expect(ids(r)).toEqual(["muito", "pouco", "agora"]);
    expect(r.sugestoes[0].motivos).toEqual(["3× no último ano", "última há 3 meses"]);
    expect(r.novas.some((n) => n.origem === "repertorio" && n.musica.id === "nunca")).toBe(true);
    expect(r.novas.some((n) => n.origem === "catalogo")).toBe(true);
    expect(r.novas).toHaveLength(2);
  });
  it("a mesma música repetida no culto conta uma vez", () => {
    const r = sugerir([mus("a")], [c("1", "2026-09-06", ["a", "a"])], { culto: alvo() });
    expect(r.sugestoes[0].motivos[0]).toBe("1× no último ano");
  });
  it("culto do mesmo tipo pesa um pouco mais, sem excluir as outras", () => {
    const h = [c("1", "2026-09-06", ["a"]), c("2", "2026-09-20", ["b"], "Culto da família")];
    const r = sugerir([mus("a"), mus("b")], h, { culto: alvo({ ocasiao: "Família" }) });
    expect(ids(r)).toEqual(["b", "a"]);
    expect(r.sugestoes[0].motivos).toContain("já usada em Família");
  });
  it("o tema escolhido pelo líder manda, também nas novas", () => {
    const h = [c("1", "2026-09-06", ["a", "b"]), c("2", "2026-08-02", ["a"]), c("3", "2026-07-05", ["a"])];
    const r = sugerir([mus("a"), mus("b", { temas: ["cura"] })], h, { culto: alvo(), tema: "cura" });
    expect(ids(r)[0]).toBe("b");
    expect(r.novas.every((n) => n.temas.includes("cura"))).toBe(true);
  });
  it("grupos de 8 misturam ritmos, não repetem título e 'ver outras' percorre todas", () => {
    const lista = [
      ...Array.from({ length: 10 }, (_, i) => mus(`l${i}`, { clima: "lenta" })),
      ...Array.from({ length: 6 }, (_, i) => mus(`a${i}`, { clima: "animada" })),
      mus("v1", { titulo: "Te Agradeço", clima: "animada" }), mus("v2", { titulo: "Te agradeço", clima: "animada" }),
    ];
    const h = [c("1", "2026-09-06", lista.map((m) => m.id)), c("2", "2026-08-02", lista.filter((m) => m.clima === "lenta").map((m) => m.id))];
    const primeiro = sugerir(lista, h, { culto: alvo() });
    expect(primeiro.sugestoes).toHaveLength(POR_LOTE);
    expect(primeiro.sugestoes.filter((s) => s.ritmo === "lenta")).toHaveLength(5);
    const todos = Array.from({ length: primeiro.lotes }, (_, lote) => sugerir(lista, h, { culto: alvo(), lote }));
    expect(new Set(todos.flatMap(ids)).size).toBe(lista.length);
    for (const r of todos) expect(ids(r).filter((i) => i === "v1" || i === "v2").length).toBeLessThan(2);
    expect(ids(sugerir(lista, h, { culto: alvo() }))).toEqual(ids(primeiro)); // estável ao reabrir
  });
  it("igreja sem histórico recebe mais músicas novas", () => {
    const r = sugerir([], [], { culto: alvo() });
    expect(r.sugestoes).toEqual([]);
    expect(r.novas).toHaveLength(3);
  });
  it("as novas de fora são atuais, e as em alta ganham preferência", () => {
    for (let i = 0; i < 30; i++) {
      const [nova] = sugerir([mus("a")], [c("1", "2026-09-06", ["a"])], { culto: alvo({ id: `culto-${i}` }) }).novas;
      expect(nova.origem === "catalogo" && nova.musica.ano! >= 2018, JSON.stringify(nova)).toBe(true);
    }
    const r = sugerir([], [], { culto: alvo(), emAlta: [{ titulo: "Deserto (Ao Vivo)", artista: "Maria Marçal" }] });
    expect(r.novas[0].musica.titulo).toBe("Deserto");
    expect(r.novas[0].motivos).toContain("em alta agora");
  });
  it("um louvor antigo ainda aparece quando é o que combina com o tema", () => {
    const r = sugerir([], [], { culto: alvo(), tema: "natal" });
    expect(r.novas.every((n) => n.temas.includes("natal"))).toBe(true);
  });
});
