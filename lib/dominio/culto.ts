// Validação de culto e de item de culto. Usado pelo servidor (nunca confiar no formulário).

import { z } from "zod";
import { interpretarTom } from "./tom";

const vazioParaNulo = (v: unknown) => (typeof v === "string" && v.trim() === "" ? null : v);

const textoOpcional = (max: number) =>
  z.preprocess(vazioParaNulo, z.string().trim().max(max).nullable()).default(null);

export const tomOpcional = z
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
  });

export const esquemaNovoCulto = z.object({
  data: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Informe a data do culto.")
    .refine((d) => !Number.isNaN(Date.parse(`${d}T00:00:00Z`)), "Data inválida."),
  // Nome é complementar: vazio vira a ocasião ou "Culto de <dia>" (ver nomePadraoCulto).
  nome: textoOpcional(200),
  ocasiao: textoOpcional(200),
  observacoes: textoOpcional(4000),
});
export type NovoCulto = z.input<typeof esquemaNovoCulto>;

export const esquemaItem = z.object({
  musicaId: z.uuid("Escolha uma música do repertório."),
  tom: tomOpcional,
  cantor: textoOpcional(120),
  observacao: textoOpcional(500),
});
export type NovoItem = z.input<typeof esquemaItem>;

export const esquemaAjusteItem = z.object({
  tom: tomOpcional,
  cantor: textoOpcional(120),
  // Pessoa cadastrada que canta (SPEC-0002). Quando vem, o nome dela substitui o texto livre.
  pessoaId: z.preprocess(vazioParaNulo, z.uuid().nullable()).default(null),
  observacao: textoOpcional(500),
});
export type AjusteItem = z.input<typeof esquemaAjusteItem>;
