// Validação de uma música nova. Usado pelo servidor (nunca confiar no formulário).

import { z } from "zod";
import { interpretarTom } from "./tom";

const vazioParaNulo = (v: unknown) => (typeof v === "string" && v.trim() === "" ? null : v);

export const esquemaNovaMusica = z.object({
  titulo: z.string().trim().min(1, "Informe o título.").max(200),
  artista: z.preprocess(vazioParaNulo, z.string().trim().max(200).nullable()).default(null),
  tomOriginal: z
    .preprocess(vazioParaNulo, z.string().nullable())
    .default(null)
    .transform((v, c) => {
      if (v === null) return null;
      const tom = interpretarTom(v);
      if (!tom) {
        c.addIssue({ code: "custom", message: `Tom inválido: "${v}". Use, por exemplo, D, Eb, F#m.` });
        return z.NEVER;
      }
      return tom.texto;
    }),
  bpm: z
    .preprocess(vazioParaNulo, z.coerce.number().int().min(20).max(300).nullable())
    .default(null),
});

export type NovaMusica = z.input<typeof esquemaNovaMusica>;
export type NovaMusicaValida = z.output<typeof esquemaNovaMusica>;

export function validarNovaMusica(entrada: NovaMusica): NovaMusicaValida {
  return esquemaNovaMusica.parse(entrada);
}
