import { afterEach, describe, expect, it, vi } from "vitest";
import { enviarAviso, esquemaAparelho, lerChaves } from "../lib/avisos/push";
import { diasAte, domingosSemCulto, ETAPAS_ESCALA, etapaDoLembrete, lideresDoCulto, textoEscala, textoLembrete } from "../lib/dominio/lembrete";

const b64 = (b: ArrayBuffer | Uint8Array) => Buffer.from(b as Uint8Array).toString("base64url");

describe("quando lembrar", () => {
  it("cada distância cai em uma etapa só", () => {
    const casos: [number, number | null][] = [[22, null], [21, 21], [15, 21], [14, 14], [8, 14], [7, 7], [4, 7], [3, 3], [2, 3], [1, 1], [0, 1], [-1, null]];
    for (const [dias, etapa] of casos) expect(etapaDoLembrete(dias), `${dias} dias`).toBe(etapa);
  });
  it("conta os dias na virada do ano", () => {
    expect(diasAte("2026-12-27", "2027-01-10")).toBe(14);
  });
  it("texto diz o culto, a data e quanto falta", () => {
    expect(textoLembrete({ nome: "Santa Ceia", data: "2027-01-03", musicas: 1, hoje: "2026-12-27" }).corpo)
      .toBe("Santa Ceia, domingo 03/01 (daqui a 7 dias). Só 1 música escolhida até agora.");
  });
});

describe("aviso de escala", () => {
  const base = { nome: "Santa Ceia", data: "2027-01-03", musicas: 0, funcoes: ["Violão", "Ministro"], aConfirmar: true };
  it("uma semana antes e na véspera", () => {
    expect([8, 7, 2, 1, 0].map((d) => etapaDoLembrete(d, ETAPAS_ESCALA))).toEqual([null, 7, 7, 1, 1]);
  });
  it("diz o dia, as funções e pede confirmação", () => {
    expect(textoEscala({ ...base, hoje: "2026-12-27" })).toEqual({
      titulo: "Você está na escala de domingo, 03/01",
      corpo: "Santa Ceia: Líder do time e Violão. As músicas ainda não foram escolhidas. Toque para confirmar se pode.",
    });
  });
  it("com músicas, convida a conferir", () => {
    expect(textoEscala({ ...base, funcoes: ["Baixo"], musicas: 4, aConfirmar: false, hoje: "2027-01-02" })).toEqual({
      titulo: "Amanhã você está na escala",
      corpo: "Santa Ceia (domingo, 03/01): Baixo. Já tem 4 músicas: confira.",
    });
  });
});

describe("quem lidera", () => {
  const m = (pessoaId: string, status: "pendente" | "confirmado" | "recusado" = "pendente") => ({ pessoaId, funcao: "Ministro", status });
  it("a escala vale mais que o responsável; sem escala, vale o responsável", () => {
    expect(lideresDoCulto([m("a"), m("b", "confirmado")], "c")).toEqual(["a", "b"]);
    expect(lideresDoCulto([{ pessoaId: "a", funcao: "Baixo", status: "confirmado" }], "c")).toEqual(["c"]);
    expect(lideresDoCulto([], null)).toEqual([]);
  });
  it("quem recusou não lidera", () => {
    expect(lideresDoCulto([m("a", "recusado")], "c")).toEqual(["c"]);
    expect(lideresDoCulto([m("a", "recusado")], "a")).toEqual([]);
  });
});

it("domingos do mês: só de hoje em diante e sem culto", () => {
  expect(domingosSemCulto("2027-01", "2027-01-05", ["2027-01-17"])).toEqual(["2027-01-10", "2027-01-24", "2027-01-31"]);
  expect(domingosSemCulto("2026-12", "2027-01-05", [])).toEqual([]);
});

describe("aviso no celular", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("só aceita os serviços de entrega dos navegadores", () => {
    const vale = (endpoint: string) => esquemaAparelho.safeParse({ endpoint, p256dh: "BA", auth: "AA" }).success;
    expect(vale("https://fcm.googleapis.com/fcm/send/x")).toBe(true);
    expect(vale("https://web.push.apple.com/x")).toBe(true);
    for (const e of ["http://fcm.googleapis.com/x", "https://fcm.googleapis.com.mal.com/x", "https://127.0.0.1/x", "https://fcm.googleapis.com:8443/x", "x"]) {
      expect(vale(e), e).toBe(false);
    }
  });

  it("sem o segredo, ou com ele malformado, fica desligado", () => {
    for (const s of [undefined, "", "so-uma", "a.b.c"]) expect(lerChaves(s, "https://x")).toBeNull();
  });

  it("cifra e assina o pedido, e entende a resposta do serviço", async () => {
    const servidor = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    const celular = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
    const publica = b64(await crypto.subtle.exportKey("raw", servidor.publicKey));
    const chaves = lerChaves(`${publica}.${(await crypto.subtle.exportKey("jwk", servidor.privateKey)).d}`, "https://app.exemplo")!;
    const aparelho = {
      endpoint: "https://fcm.googleapis.com/fcm/send/abc",
      p256dh: b64(await crypto.subtle.exportKey("raw", celular.publicKey)),
      auth: b64(crypto.getRandomValues(new Uint8Array(16))),
    };
    const aviso = { titulo: "Escolha as músicas", corpo: "corpo secreto", caminho: "/x", marca: "m" };
    let status = 201;
    let pedido: RequestInit | undefined;
    vi.stubGlobal("fetch", async (_: string, init: RequestInit) => {
      pedido = init;
      return new Response(null, { status });
    });
    vi.spyOn(console, "error").mockImplementation(() => {});

    expect(await enviarAviso(aparelho, aviso, chaves)).toBe("entregue");
    const cab = new Headers(pedido!.headers);
    expect(cab.get("content-encoding")).toBe("aes128gcm");
    expect(Buffer.from(pedido!.body as Uint8Array).toString("latin1")).not.toContain("secreto");
    const jwt = /t=([^,]+)/.exec(cab.get("authorization")!)![1];
    const [c, p, a] = jwt.split(".");
    expect(JSON.parse(Buffer.from(p, "base64url").toString())).toMatchObject({ aud: "https://fcm.googleapis.com", sub: "https://app.exemplo" });
    expect(await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, servidor.publicKey, Buffer.from(a, "base64url"), Buffer.from(`${c}.${p}`))).toBe(true);

    status = 410;
    expect(await enviarAviso(aparelho, aviso, chaves)).toBe("expirado");
    status = 500;
    expect(await enviarAviso(aparelho, aviso, chaves)).toBe("falhou");
  });
});
