"use server";

import { ZodError } from "zod";
import { enviarAviso } from "@/lib/avisos/push";
import { esquecerAparelho, proximaEscalaDoUsuario, registrarAparelho } from "@/lib/db/lembretes";
import { hojeEmBrasilia } from "@/lib/dominio/datas";
import { caminhoCulto, textoEscala } from "@/lib/dominio/lembrete";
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
  // O primeiro aviso já é útil: diz o próximo dia em que a pessoa serve, se houver.
  const hoje = hojeEmBrasilia();
  const proxima = await proximaEscalaDoUsuario(obterDb(), usuario.id, hoje);
  const texto = proxima
    ? textoEscala({ ...proxima, hoje })
    : { titulo: "Avisos ligados", corpo: "Quando você entrar numa escala, o app avisa aqui alguns dias antes." };
  const caminho = proxima ? caminhoCulto(proxima.ctx.igrejaSlug, proxima.cultoId) : "/";
  const r = await enviarAviso(salvo, { ...texto, caminho, marca: "avisos-ligados" }, chaves);
  if (r === "expirado") await esquecerAparelho(obterDb(), usuario.id, salvo.endpoint);
  return r === "entregue" ? { ok: true } : { erro: "O aviso de teste não saiu. Tente ligar de novo em instantes." };
}

export async function desligarAvisos(endpoint: string): Promise<void> {
  const usuario = await exigirUsuario();
  await esquecerAparelho(obterDb(), usuario.id, String(endpoint));
}
