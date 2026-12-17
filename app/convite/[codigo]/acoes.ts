"use server";

import { redirect } from "next/navigation";
import { aceitarConvite } from "@/lib/db/convites";
import { exigirUsuario, obterDb } from "@/lib/servidor";

export async function aceitar(codigo: string): Promise<void> {
  const usuario = await exigirUsuario();
  const slug = await aceitarConvite(obterDb(), usuario.id, codigo);
  redirect(slug ? `/${slug}/escalas` : `/convite/${codigo}`);
}
