// Validação de uma música nova. Usado pelo servidor (nunca confiar no formulário).

import { z } from "zod";
import { esquemaClima, normalizarTemas } from "./ciclo-culto";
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

const textoOpcional = (max: number) =>
  z.preprocess(vazioParaNulo, z.string().trim().max(max).nullable()).default(null);

// Só aceitamos endereços http(s): evita "javascript:" e afins virarem link na tela.
const linkOpcional = z
  .preprocess(vazioParaNulo, z.string().trim().max(500).nullable())
  .default(null)
  .refine((v) => v === null || /^https?:\/\/[^\s]+$/i.test(v), "Link inválido: use um endereço começando com https://.");

const LIMITE_TEXTO_LONGO = 20_000;

export const esquemaEdicaoMusica = esquemaNovaMusica.extend({
  compasso: textoOpcional(20),
  observacoes: textoOpcional(4000),
  cifra: z
    .preprocess(vazioParaNulo, z.string().max(LIMITE_TEXTO_LONGO, "Cifra longa demais.").nullable())
    .default(null),
  tomCifra: esquemaNovaMusica.shape.tomOriginal,
  linkVideo: linkOpcional,
  linkAudio: linkOpcional,
  linkCifra: linkOpcional,
  linkSpotify: linkOpcional,
  linkLetra: linkOpcional,
  clima: esquemaClima,
  // Texto separado por vírgulas na tela; lista limpa no banco (RF-23).
  temas: z.union([z.string(), z.array(z.string())]).optional().transform((v) => (v === undefined ? undefined : normalizarTemas(v))),
  // Mapa da música e notas para o VS (RF-14 e VS nível 1).
  mapa: textoOpcional(500),
  notasVs: textoOpcional(1000),
});
export type EdicaoMusica = z.input<typeof esquemaEdicaoMusica>;

export const esquemaLetra = z.object({
  letra: z
    .preprocess(vazioParaNulo, z.string().max(LIMITE_TEXTO_LONGO, "Letra longa demais.").nullable())
    .default(null),
});

export const esquemaParte = z.object({
  titulo: z.string().trim().min(1, "Dê um nome à parte (ex.: Refrão).").max(200),
  conteudo: z.string().max(LIMITE_TEXTO_LONGO).default(""),
});
export type ParteEntrada = z.input<typeof esquemaParte>;

/** Situação do arranjo (RF-11), na ordem em que a música fica pronta. */
export const SITUACOES = ["nao_tirada", "em_andamento", "tirada", "revisada"] as const;
export type Situacao = (typeof SITUACOES)[number];
export const situacaoValida = z.enum(SITUACOES);
export const ROTULO_SITUACAO: Record<Situacao, string> = {
  nao_tirada: "Não tirada",
  em_andamento: "Em andamento",
  tirada: "Tirada",
  revisada: "Revisada",
};
