"use server";

import { ZodError } from "zod";
import { enviarAviso } from "@/lib/avisos/push";
import { esquecerAparelho, registrarAparelho } from "@/lib/db/lembretes";
import { chavesAvisos, exigirUsuario, obterDb } from "@/lib/servidor";

export type EstadoAvisos = { ok?: boolean; erro?: string };

/** Liga este aparelho à conta e manda na hora um aviso de teste: se ele chega, os lembretes chegam. */
export async function ligarAvisos(aparelho: { endpoint: string; p256dh: string; auth: string }): Promise<EstadoAvisos> {
  const usuario = await exigirUsuario();
  const chaves = chavesAvisos();
  if (!chaves) return { erro: "Os avisos ainda não foram configurados no servidor." };
  let salvo;
  try {
    salvo = await registrarAparelho(obterDb(), usuario.id, aparelho);
  } catch (e) {
    if (e instanceof ZodError) return { erro: e.issues[0]?.message };
    throw e;
  }
  const r = await enviarAviso(
    salvo,
    { titulo: "Avisos ligados", corpo: "Você será lembrado aqui de escolher as músicas quando liderar um culto.", caminho: "/", marca: "avisos-ligados" },
    chaves,
  );
  if (r === "expirado") await esquecerAparelho(obterDb(), usuario.id, salvo.endpoint);
  return r === "entregue" ? { ok: true } : { erro: "O aviso de teste não saiu. Tente ligar de novo em instantes." };
}

export async function desligarAvisos(endpoint: string): Promise<void> {
  const usuario = await exigirUsuario();
  await esquecerAparelho(obterDb(), usuario.id, String(endpoint));
}
