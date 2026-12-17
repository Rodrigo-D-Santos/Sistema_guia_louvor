// Envio de e-mail. Na Entrega 0 só existe o modo "console" (o link aparece no
// terminal do `npm run dev`). O provedor de produção ainda será escolhido
// (candidato: Cloudflare Email Service, para manter tudo na Cloudflare).

export type Email = { para: string; assunto: string; texto: string };

export async function enviarEmail(modo: string, email: Email): Promise<void> {
  if (modo === "console") {
    console.log(`\n[email] Para: ${email.para}\n[email] Assunto: ${email.assunto}\n${email.texto}\n`);
    return;
  }
  throw new Error(
    `Envio de e-mail não configurado (EMAIL_MODO="${modo}"). Use EMAIL_MODO=console em desenvolvimento.`,
  );
}
