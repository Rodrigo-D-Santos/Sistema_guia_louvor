import { describe, expect, it } from "vitest";
import {
  linkWhatsapp,
  melhorPlayer,
  normalizarTemas,
  playerDe,
  sugestoesDeHabitual,
  temasDoRepertorio,
  textoAviso,
} from "../lib/dominio/ciclo-culto";
import { resumirTons } from "../lib/dominio/tons-pessoa";

describe("aviso para a equipe", () => {
  const texto = textoAviso({
    nome: "Santa Ceia",
    data: "2027-01-03",
    ocasiao: "Santa Ceia",
    responsavel: "Ana",
    itens: [
      { titulo: "Música 1", tom: "D", cantor: "Lia", situacao: null },
      { titulo: "Música 2", tom: null, cantor: null, situacao: "não tirada" },
    ],
    escala: [
      { funcao: "Ministro", nome: "Ana" },
      { funcao: "Vocal", nome: "Lia" },
      { funcao: "Vocal", nome: "Rui" },
    ],
    link: "https://app.exemplo/igreja/cultos/1",
  });

  it("traz músicas numeradas com tom, quem canta e o que falta tirar", () => {
    expect(texto).toContain("À frente: Ana");
    expect(texto).toContain("1. Música 1 (tom D · Lia)");
    expect(texto).toContain("2. Música 2 (não tirada)");
  });

  it("agrupa a escala por função com o rótulo da tela", () => {
    expect(texto).toContain("Líder do time: Ana");
    expect(texto).toContain("Vocal: Lia, Rui");
    expect(texto).not.toMatch(/Santa Ceia\* · .* · Santa Ceia/);
  });

  it("monta o link do WhatsApp com o texto codificado", () => {
    expect(linkWhatsapp("a b\nc")).toBe("https://wa.me/?text=a%20b%0Ac");
  });
});

describe("sugestão de tom habitual depois do culto", () => {
  const item = { pessoaId: "lia", musicaId: "m1", titulo: "M", cantor: "Lia", tomExecutado: "F" };
  const vez = (tom: string, data: string) => ({ tom, data, culto: "c" });

  it("sugere quando a pessoa ainda não tem habitual", () => {
    expect(sugestoesDeHabitual([item], new Map())).toMatchObject([{ tom: "F", motivo: "sem_habitual" }]);
  });

  it("sugere quando repetiu um tom diferente do habitual", () => {
    const tons = new Map([["lia:m1", resumirTons("E", null, [vez("F", "2027-01-01")])]]);
    expect(sugestoesDeHabitual([item], tons)).toMatchObject([{ tom: "F", habitual: "E", motivo: "repetiu" }]);
  });

  it("não sugere quando foi uma vez só, quando já é o habitual ou sem pessoa", () => {
    const umaVez = new Map([["lia:m1", resumirTons("E", null, [vez("E", "2027-01-01")])]]);
    expect(sugestoesDeHabitual([item], umaVez)).toEqual([]);
    const jaE = new Map([["lia:m1", resumirTons("F", null, [])]]);
    expect(sugestoesDeHabitual([item], jaE)).toEqual([]);
    expect(sugestoesDeHabitual([{ ...item, pessoaId: null }], new Map())).toEqual([]);
  });
});

describe("temas", () => {
  it("limpa, deixa minúsculo e tira repetidos", () => {
    expect(normalizarTemas(" Cruz,  Espírito   Santo ; cruz,,")).toEqual(["cruz", "espírito santo"]);
    expect(normalizarTemas(null)).toEqual([]);
  });

  it("conta os temas do repertório do mais comum ao menos comum", () => {
    expect(temasDoRepertorio([{ temas: ["cruz"] }, { temas: ["ceia", "cruz"] }, { temas: [] }])).toEqual([
      { tema: "cruz", vezes: 2 },
      { tema: "ceia", vezes: 1 },
    ]);
  });
});

describe("player oficial incorporado", () => {
  it("YouTube em várias formas de link", () => {
    for (const l of [
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10",
      "https://youtu.be/dQw4w9WgXcQ",
      "https://m.youtube.com/shorts/dQw4w9WgXcQ",
      "https://music.youtube.com/watch?v=dQw4w9WgXcQ",
    ]) {
      expect(playerDe(l)?.src).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
    }
  });

  it("Spotify e Deezer", () => {
    expect(playerDe("https://open.spotify.com/intl-pt/track/4uLU6hMCjMI75M1A2tKUQC?si=x")?.src).toBe(
      "https://open.spotify.com/embed/track/4uLU6hMCjMI75M1A2tKUQC",
    );
    expect(playerDe("https://www.deezer.com/br/track/3135556")?.src).toBe("https://widget.deezer.com/widget/auto/track/3135556");
  });

  it("recusa link estranho e escolhe o primeiro possível", () => {
    expect(playerDe("javascript:alert(1)")).toBeNull();
    expect(playerDe("https://evil.com/watch?v=dQw4w9WgXcQ")).toBeNull();
    expect(playerDe("https://youtube.com/watch?v=<script>")).toBeNull();
    expect(melhorPlayer([null, "https://cifraclub.com.br/x", "https://youtu.be/dQw4w9WgXcQ"])?.fonte).toBe("YouTube");
  });
});
