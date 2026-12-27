import { describe, expect, it, vi } from "vitest";
import { listarEmAlta, mapearFaixa } from "../lib/catalogo/deezer";

const faixa = {
  id: 137726415,
  title: "Pra Onde Iremos? (feat. Fulano) Ao Vivo",
  title_short: "Pra Onde Iremos? (feat. Fulano)",
  title_version: "Ao Vivo",
  link: "https://www.deezer.com/track/137726415",
  duration: 271,
  bpm: 140.15,
  artist: { name: "Gabriela Rocha" },
  album: { title: "Até Transbordar", cover_medium: "https://cdn-images.dzcdn.net/images/cover/x/250x250.jpg" },
};

describe("catálogo Deezer", () => {
  it("converte a faixa com título curto, BPM arredondado e capa", () => {
    expect(mapearFaixa(faixa)).toEqual({
      id: "137726415",
      titulo: "Pra Onde Iremos? (feat. Fulano)",
      versao: "Ao Vivo",
      artista: "Gabriela Rocha",
      album: "Até Transbordar",
      capa: "https://cdn-images.dzcdn.net/images/cover/x/250x250.jpg",
      link: "https://www.deezer.com/track/137726415",
      duracaoSeg: 271,
      bpm: 140,
    });
  });

  it("descarta links e imagens fora dos domínios da Deezer e dados incompletos", () => {
    const suspeita = { ...faixa, link: "javascript:alert(1)" };
    expect(mapearFaixa(suspeita)).toBeNull();
    const capaEstranha = { ...faixa, album: { cover_medium: "https://exemplo.com/x.jpg" } };
    expect(mapearFaixa(capaEstranha)?.capa).toBeNull();
    expect(mapearFaixa({ ...faixa, artist: {} })).toBeNull();
    expect(mapearFaixa({ ...faixa, bpm: 0 })?.bpm).toBeNull();
    expect(mapearFaixa(null)).toBeNull();
  });
});

describe("em alta", () => {
  it("lê a playlist, descarta faixa incompleta e guarda por uma hora", async () => {
    const boa = { id: 1, title_short: "Céu", link: "https://www.deezer.com/track/1", artist: { name: "Cantora" }, album: {} };
    const falso = vi.fn(async () => Response.json({ data: [boa, { id: 2 }] }));
    vi.stubGlobal("fetch", falso);
    try {
      expect((await listarEmAlta(0)).map((f) => f.titulo)).toEqual(["Céu"]);
      await listarEmAlta(1000);
      expect(falso).toHaveBeenCalledTimes(1);
      await listarEmAlta(3_700_000);
      expect(falso).toHaveBeenCalledTimes(2);
      falso.mockImplementation(async () => Response.json({ error: { code: 800 } }));
      await expect(listarEmAlta(9_000_000)).rejects.toThrow();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
