// Ritmo e tema de cada música sem ninguém precisar marcar à mão. Ordem de confiança:
//  1. o que a equipe marcou na ficha (clima e temas);
//  2. o catálogo de louvores conhecidos (curadoria.ts), pelo título e artista;
//  3. palavras do título e da letra (temas) e o BPM (ritmo).
// Nada é gravado: a classificação é calculada na leitura, então melhorar a regra ou o catálogo
// vale na hora para o repertório inteiro, e a ficha guarda só o que alguém decidiu.

import { mesmaMusica, normalizarNome } from "./busca";
import { CURADORIA, type MusicaCurada } from "./curadoria";

export type Ritmo = "animada" | "lenta";

export const TEMAS = [
  "adoração", "celebração", "gratidão", "intimidade", "consagração", "espírito santo", "avivamento",
  "salvação", "ceia", "amor de deus", "fé", "cura", "libertação", "consolo", "primícias", "família",
  "missões", "volta de jesus", "páscoa", "natal",
] as const;
export type Tema = (typeof TEMAS)[number];

export const ROTULO_TEMA: Record<Tema, string> = {
  "adoração": "Adoração", "celebração": "Celebração", "gratidão": "Gratidão", intimidade: "Intimidade com Deus",
  "consagração": "Consagração", "espírito santo": "Espírito Santo", avivamento: "Avivamento", "salvação": "Salvação",
  ceia: "Santa Ceia", "amor de deus": "Amor de Deus", "fé": "Fé", cura: "Cura", "libertação": "Libertação",
  consolo: "Consolo", "primícias": "Primícias", "família": "Família", "missões": "Missões",
  "volta de jesus": "Volta de Jesus", "páscoa": "Páscoa", natal: "Natal",
};

export const lerTema = (v: string | undefined): Tema | undefined => TEMAS.find((t) => t === v);
export const lerRitmo = (v: string | undefined): Ritmo | undefined => (v === "animada" || v === "lenta" ? v : undefined);

// Palavras sem acento, como normalizarNome devolve. Só termos que apontam bem para o tema.
const PALAVRAS: Record<Tema, RegExp> = {
  "adoração": /\b(ador\w*|cordeiro santo|santo santo|digno|majestade|exalt\w+)\b/g,
  "celebração": /\b(celebr\w*|louve|jubilo|alegria|danca\w*|festa|palmas)\b/g,
  "gratidão": /\b(grat[oa]|tu es bom|gratidao|agradec\w*|obrigado)\b/g,
  intimidade: /\b(lugar secreto|tua presenca|te buscar|te busco|intimidade|perto de ti)\b/g,
  "consagração": /\b(consagr\w*|me rendo|rendid[oa]|altar|me entrego|quebrantad\w*)\b/g,
  "espírito santo": /\b(espirito santo|santo espirito|espirito vem|vem espirito|enche me)\b/g,
  avivamento: /\b(aviv\w*|incend\w*|faz arde\w|fogo|faz chover)\b/g,
  "salvação": /\b(salvacao|salvador|me salvou|cruz|calvario|perdao|perdoad\w*|redentor)\b/g,
  ceia: /\b(sangue|ceia|calice|corpo partido|comunhao|cruz)\b/g,
  "amor de deus": /\b(teu amor|seu amor|me ama|amor de deus|ousado amor)\b/g,
  "fé": /\b(fe|mostarda|montanhas se moverao|promessas?|impossivel|crer|creio|confio|confiar)\b/g,
  cura: /\b(cura|curas|curar|curado|sara|sarar|sarado)\b/g,
  "libertação": /\b(libert\w*|liberdade|livre|correntes|cadeias|vitoria|vitorioso|guerras?|muralhas?)\b/g,
  consolo: /\b(consol\w*|refugio|abrigo|descans\w*|lagrimas?|chorando|acalma)\b/g,
  "primícias": /\b(primicias?|ofertas?|jireh|provisao|provedor|colheita)\b/g,
  "família": /\b(familias?|minha casa|meu lar|meus filhos)\b/g,
  "missões": /\b(missoes|missao|nacoes|envia me|usa me|te usar|ide)\b/g,
  "volta de jesus": /\b(maranata|voltara|esperamos|noiva|ora vem|vem senhor jesus)\b/g,
  "páscoa": /\b(ressuscit\w*|ressurreicao|ressurreto|sepulcros?|tumulo|ele vive)\b/g,
  natal: /\b(natal|belem|manjedoura|menino nos nasceu)\b/g,
};

/** Temas que as palavras indicam. No título basta uma; na letra o termo precisa se repetir. */
export function temasPorPalavras(titulo: string, letra?: string | null): Tema[] {
  const t = normalizarNome(titulo);
  const l = letra ? normalizarNome(letra) : "";
  return TEMAS.map((tema) => ({
    tema,
    peso: (t.match(PALAVRAS[tema])?.length ?? 0) * 10 + (l.match(PALAVRAS[tema])?.length ?? 0),
  }))
    .filter((x) => x.peso >= 3)
    .sort((a, b) => b.peso - a.peso)
    .slice(0, 3)
    .map((x) => x.tema);
}

const PARTES = /\s*[/+]\s*/;

function doCatalogo(titulo: string, artista: string | null): { certas: MusicaCurada[]; soTitulo: MusicaCurada[] } {
  const nome = normalizarNome(titulo);
  const certas = CURADORIA.filter((c) => mesmaMusica({ titulo, artista }, c));
  if (certas.length > 0) return { certas, soTitulo: [] };
  // Outra gravação de um título longo é quase sempre a mesma composição: o tema vale, o ritmo não.
  // Título curto ("Único", "Cura") pode ser outra música, então não arrisca.
  const soTitulo = nome.split(" ").length >= 3 ? CURADORIA.filter((c) => normalizarNome(c.titulo) === nome) : [];
  return { certas: [], soTitulo };
}

export type Classificavel = {
  titulo: string;
  artista: string | null;
  clima?: string | null;
  temas?: string[];
  letra?: string | null;
  bpm?: number | null;
};
export type Classificacao = { ritmo: Ritmo | null; temas: string[] };

export function classificar(m: Classificavel): Classificacao {
  let achadas = doCatalogo(m.titulo, m.artista);
  // Medley ("A / B + C"): junta o que se sabe de cada parte.
  if (achadas.certas.length + achadas.soTitulo.length === 0 && PARTES.test(m.titulo)) {
    const partes = m.titulo.split(PARTES).filter(Boolean).map((p) => doCatalogo(p, m.artista));
    achadas = { certas: partes.flatMap((p) => p.certas), soTitulo: partes.flatMap((p) => p.soTitulo) };
  }
  const { certas, soTitulo } = achadas;

  const ritmos = new Set(certas.map((c) => c.ritmo));
  const ritmo =
    lerRitmo(m.clima ?? undefined) ??
    (ritmos.size === 1 ? [...ritmos][0] : null) ??
    (m.bpm ? (m.bpm >= 110 ? "animada" : "lenta") : null);

  const daEquipe = m.temas ?? [];
  if (daEquipe.length > 0) {
    // Etiqueta livre ("cruz") também entra no tema comum correspondente ("salvação").
    return { ritmo, temas: [...new Set([...daEquipe, ...daEquipe.flatMap((t) => temasPorPalavras(t))])] };
  }
  const conhecidas = [...certas, ...soTitulo].flatMap((c) => c.temas);
  return { ritmo, temas: [...new Set(conhecidas.length > 0 ? conhecidas : temasPorPalavras(m.titulo, m.letra))] };
}

/** A música com clima e temas já preenchidos pela classificação (o que a equipe marcou prevalece). */
export function comClassificacao<T extends Classificavel>(m: T): T & { clima: string | null; temas: string[] } {
  const c = classificar(m);
  return { ...m, clima: c.ritmo, temas: c.temas };
}

/** Louvores do catálogo que a igreja ainda não tem (compara só o título: outra versão já conta). */
export function foraDoRepertorio(repertorio: { titulo: string }[]): MusicaCurada[] {
  const titulos = new Set(repertorio.flatMap((m) => [m.titulo, ...m.titulo.split(PARTES)]).map(normalizarNome));
  return CURADORIA.filter((c) => c.sugerir && !titulos.has(normalizarNome(c.titulo)));
}

/** Ano aproximado do louvor, quando ele está no catálogo. */
export function anoConhecido(m: { titulo: string; artista: string | null }): number | null {
  const anos = CURADORIA.flatMap((c) => (c.ano && mesmaMusica(m, c) ? [c.ano] : []));
  return anos.length > 0 ? Math.min(...anos) : null;
}
