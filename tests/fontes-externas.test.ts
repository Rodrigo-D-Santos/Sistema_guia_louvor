import { describe, expect, it } from "vitest";
import { escolherResultado, letraValida } from "../lib/catalogo/lrclib";
import { linkDoPrimeiroVideo } from "../lib/catalogo/youtube";

describe("LRCLIB", () => {
  it("aceita só letra de texto utilizável", () => {
    expect(letraValida({ plainLyrics: "Linha sintética um\r\nLinha sintética dois\n\n\n\nfim" })).toBe(
      "Linha sintética um\nLinha sintética dois\n\nfim",
    );
    expect(letraValida({ instrumental: true, plainLyrics: "qualquer texto longo aqui" })).toBeNull();
    expect(letraValida({ plainLyrics: "curta" })).toBeNull();
    expect(letraValida(null)).toBeNull();
  });

  it("escolhe o resultado com o mesmo título e artista (sem acento e sem Ao Vivo)", () => {
    const r = [
      { trackName: "Outra", artistName: "Banda X", plainLyrics: "letra errada da outra música" },
      { trackName: "Canção Exemplo (Ao Vivo)", artistName: "Banda Y", plainLyrics: "letra de outro artista aqui" },
      { trackName: "Cancao Exemplo", artistName: "banda x", plainLyrics: "letra certa da versão sintética" },
    ];
    expect(escolherResultado(r, "Canção Exemplo", "Banda X")).toBe("letra certa da versão sintética");
    expect(escolherResultado(r, "Nada", "Banda X")).toBeNull();
    expect(escolherResultado("lixo", "Canção Exemplo", null)).toBeNull();
  });
});

describe("YouTube", () => {
  it("monta o link só com id de vídeo válido", () => {
    expect(linkDoPrimeiroVideo({ items: [{ id: { videoId: "abc" } }, { id: { videoId: "dQw4w9WgXcQ" } }] })).toBe(
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    );
    expect(linkDoPrimeiroVideo({ items: [{ id: { videoId: "javascript:x" } }] })).toBeNull();
    expect(linkDoPrimeiroVideo(null)).toBeNull();
  });
});
