// Tom (RN-07, SPEC-0002): tônica + acidente opcional + "m" opcional para menor.
// A grafia digitada é preservada (C# continua C#, Db continua Db): só
// normalizamos maiúscula da tônica e espaços. Nada é inferido.

const TOM = /^([A-Ga-g])([#b]?)(m?)$/;

export type Tom = { tonica: string; acidente: "" | "#" | "b"; menor: boolean; texto: string };

export function interpretarTom(entrada: string): Tom | null {
  const limpo = entrada.trim().replace(/\s+/g, "");
  const m = TOM.exec(limpo);
  if (!m) return null;
  const tonica = m[1].toUpperCase();
  const acidente = m[2] as Tom["acidente"];
  const menor = m[3] === "m";
  return { tonica, acidente, menor, texto: `${tonica}${acidente}${menor ? "m" : ""}` };
}

export function tomValido(entrada: string): boolean {
  return interpretarTom(entrada) !== null;
}
