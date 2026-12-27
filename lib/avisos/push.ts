// Aviso no celular por Web Push: padrão aberto dos navegadores, sem custo e sem guardar telefone.
// O texto vai cifrado até o aparelho; Google, Apple, Mozilla e Microsoft só entregam.

import { buildPushPayload } from "@block65/webcrypto-web-push";
import { z } from "zod";

// Só os serviços de entrega dos navegadores. O endereço vem do aparelho e o servidor faz um
// POST para ele: sem esta lista, alguém poderia apontar o servidor para qualquer lugar.
const SERVICOS = [
  /^fcm\.googleapis\.com$/,
  /^web\.push\.apple\.com$/,
  /^updates\.push\.services\.mozilla\.com$/,
  /^[a-z0-9-]+\.notify\.windows\.com$/,
];

const base64url = (max: number) => z.string().min(1).max(max).regex(/^[A-Za-z0-9_-]+={0,2}$/);

export const esquemaAparelho = z.object({
  endpoint: z.string().max(1000).refine((v) => {
    try {
      const u = new URL(v);
      return u.protocol === "https:" && u.port === "" && SERVICOS.some((s) => s.test(u.hostname));
    } catch {
      return false;
    }
  }, "Este navegador usa um serviço de avisos que o app não conhece."),
  p256dh: base64url(120),
  auth: base64url(40),
});
export type DadosAparelho = z.infer<typeof esquemaAparelho>;

export type ChavesAvisos = { publica: string; privada: string; contato: string };

/** Lê o segredo AVISOS_CHAVES ("publica.privada"). Sem ele, os avisos no celular ficam desligados. */
export function lerChaves(segredo: string | undefined, contato: string): ChavesAvisos | null {
  const [publica, privada, sobra] = (segredo ?? "").trim().split(".");
  return publica && privada && sobra === undefined ? { publica, privada, contato } : null;
}

/** `caminho` abre ao tocar; avisos com a mesma `marca` se substituem na tela em vez de acumular. */
export type Aviso = { titulo: string; corpo: string; caminho: string; marca: string };

/** "expirado": a pessoa desligou os avisos ou trocou de aparelho; o cadastro deve ser apagado. */
export type Resultado = "entregue" | "expirado" | "falhou";

export async function enviarAviso(aparelho: DadosAparelho, aviso: Aviso, chaves: ChavesAvisos): Promise<Resultado> {
  try {
    const pedido = await buildPushPayload(
      { data: JSON.stringify(aviso), options: { ttl: 24 * 60 * 60, urgency: "normal" } },
      { endpoint: aparelho.endpoint, expirationTime: null, keys: { p256dh: aparelho.p256dh, auth: aparelho.auth } },
      { subject: chaves.contato, publicKey: chaves.publica, privateKey: chaves.privada },
    );
    const resposta = await fetch(aparelho.endpoint, { ...pedido, redirect: "manual" } as RequestInit);
    if (resposta.ok) return "entregue";
    if (resposta.status === 404 || resposta.status === 410) return "expirado";
    console.error(`aviso não entregue: HTTP ${resposta.status} em ${new URL(aparelho.endpoint).hostname}`);
  } catch (e) {
    console.error("aviso não entregue:", e instanceof Error ? e.message : e);
  }
  return "falhou";
}
