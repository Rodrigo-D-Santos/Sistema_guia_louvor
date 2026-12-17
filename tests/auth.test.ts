import { describe, expect, it } from "vitest";
import { criarAuth, googleVerificaEndereco } from "../lib/auth";
import { criarDb } from "../lib/db/conexao";

describe("login do LouvorApp", () => {
  it.each([
    ["ana@gmail.com", true, undefined, true],
    ["ana@igreja.example", true, "igreja.example", true],
    ["ana@gmail.com", false, undefined, false],
    ["ana@igreja.example", true, undefined, false],
    ["ana@igreja.example", true, "outro.example", false],
    [undefined, true, undefined, false],
  ])("confere a identidade Google para %s", (email, verificado, dominio, esperado) => {
    expect(googleVerificaEndereco(email, verificado, dominio)).toBe(esperado);
  });

  it("não expõe as rotas de link mágico com o método desabilitado", async () => {
    const baseURL = "https://tomguia.example";
    const auth = criarAuth(criarDb("postgres://teste:teste@127.0.0.1/tomguia_teste"), {
      baseURL,
      secret: "segredo-ficticio-apenas-para-o-teste-de-auth",
      linkMagicoLocal: false,
    });

    const pedido = await auth.handler(new Request(`${baseURL}/api/auth/sign-in/magic-link`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: baseURL },
      body: JSON.stringify({ email: "ana@example.com" }),
    }));
    const verificacao = await auth.handler(new Request(`${baseURL}/api/auth/magic-link/verify`));

    expect(pedido.status).toBe(404);
    expect(verificacao.status).toBe(404);
  });
});
