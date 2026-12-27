import { describe, expect, it } from "vitest";
import { combinaComBusca, lerFiltroUso, linksDeBusca, melhorFicha, mesmaMusica, normalizarNome } from "../lib/dominio/busca";
import { diaDaSemana, nomePadraoCulto } from "../lib/dominio/datas";

describe("busca de músicas", () => {
  it("normaliza acento, caixa e (Ao Vivo)", () => {
    expect(normalizarNome("Canção Exemplo (Ao Vivo)")).toBe("cancao exemplo");
    expect(normalizarNome(null)).toBe("");
  });

  it("reaproveita só a mesma versão: título e artista iguais, ou ficha sem artista", () => {
    expect(mesmaMusica({ titulo: "Canção Exemplo", artista: "Banda X" }, { titulo: "Cancao exemplo (Ao Vivo)", artista: "banda x" })).toBe(true);
    expect(mesmaMusica({ titulo: "Canção Exemplo", artista: null }, { titulo: "Canção Exemplo", artista: "Outra" })).toBe(true);
    expect(mesmaMusica({ titulo: "Canção Exemplo", artista: "Banda X" }, { titulo: "Canção Exemplo", artista: "Banda Y" })).toBe(false);
    expect(mesmaMusica({ titulo: "Canção", artista: null }, { titulo: "Canção Exemplo", artista: null })).toBe(false);
  });

  it("aceita variações do nome do artista quando um contém o outro", () => {
    expect(mesmaMusica({ titulo: "Canção Exemplo", artista: "Fulano Silva" }, { titulo: "Canção Exemplo", artista: "Fulano Silva de Souza" })).toBe(true);
    expect(mesmaMusica({ titulo: "Canção Exemplo", artista: "Banda X Ao Vivo" }, { titulo: "Canção Exemplo", artista: "Banda X" })).toBe(true);
    expect(mesmaMusica({ titulo: "Canção Exemplo", artista: "Fulano" }, { titulo: "Canção Exemplo", artista: "Fulanoide" })).toBe(false);
    const fichas = [
      { id: 1, titulo: "Canção Exemplo", artista: "Banda X Ao Vivo" },
      { id: 2, titulo: "Canção Exemplo", artista: "Banda X" },
    ];
    expect(melhorFicha(fichas, { titulo: "Canção Exemplo", artista: "banda x" })?.id).toBe(2);
  });

  it("busca por palavras no título ou artista, sem acento", () => {
    const ficha = { titulo: "Canção Exemplo", artista: "Banda Sintética" };
    expect(combinaComBusca(ficha, "cancao sintetica")).toBe(true);
    expect(combinaComBusca(ficha, "outra")).toBe(false);
  });

  it("monta links de busca com título e artista codificados", () => {
    const l = linksDeBusca("Canção & Exemplo", "Banda X");
    expect(l.cifraClub).toBe("https://www.cifraclub.com.br/?q=Can%C3%A7%C3%A3o%20%26%20Exemplo%20Banda%20X");
    expect(l.youtube).toContain("youtube.com/results?search_query=");
    expect(l.spotify.startsWith("https://open.spotify.com/search/")).toBe(true);
    expect(linksDeBusca("Só título", null).letras).toBe("https://www.letras.mus.br/?q=S%C3%B3%20t%C3%ADtulo");
  });

  it("filtro de uso aceita só valores conhecidos", () => {
    expect(lerFiltroUso("tocadas")).toBe("tocadas");
    expect(lerFiltroUso("x")).toBe("todas");
  });
});

describe("novo culto", () => {
  it("mostra o dia da semana sem depender do fuso", () => {
    expect(diaDaSemana("2026-12-20")).toBe("domingo");
    expect(diaDaSemana("2026-12-23")).toBe("quarta");
    expect(diaDaSemana("2026-02-30")).toBeNull();
  });

  it("nome padrão pela ocasião ou pelo dia", () => {
    expect(nomePadraoCulto("2026-12-20")).toBe("Culto de domingo");
    expect(nomePadraoCulto("2026-12-24", " Culto de Natal ")).toBe("Culto de Natal");
  });
});

describe("versão no título", () => {
  it("ignora '- Ao Vivo' no fim, sem cortar títulos com hífen", () => {
    expect(mesmaMusica({ titulo: "Sublime", artista: "FHOP" }, { titulo: "Sublime - Ao Vivo", artista: "fhop music" })).toBe(true);
    expect(mesmaMusica({ titulo: "Aviva-nos", artista: null }, { titulo: "Aviva", artista: "X" })).toBe(false);
  });
});
