// Sugestões de músicas para um culto. Tudo explicável: cada sugestão leva os motivos que aparecem
// na tela. A nota soma uso no último ano, descanso desde a última vez, tipo do culto e tema.

import { mesmaMusica, normalizarNome } from "./busca";
import { anoConhecido, classificar, foraDoRepertorio, ROTULO_TEMA, type Ritmo, type Tema } from "./classificacao";
import type { MusicaCurada } from "./curadoria";
import { mesesAntes } from "./estatisticas";
import type { Situacao } from "./musica";

// ---------------------------------------------------------------- tipo do culto

type TipoCulto = { chave: string; rotulo: string; padrao: RegExp; temas: Tema[] };

const TIPOS: TipoCulto[] = [
  { chave: "ceia", rotulo: "Santa Ceia", padrao: /\bceia\b/, temas: ["ceia", "salvação"] },
  { chave: "primicias", rotulo: "Primícias", padrao: /\bprimicias?\b/, temas: ["primícias", "gratidão"] },
  { chave: "familia", rotulo: "Família", padrao: /\bfamilias?\b/, temas: ["família", "gratidão"] },
  { chave: "missoes", rotulo: "Missões", padrao: /\b(missoes|missao|missionari[oa])\b/, temas: ["missões", "salvação"] },
  { chave: "libertacao", rotulo: "Cura e libertação", padrao: /\b(cura|libertacao)\b/, temas: ["libertação", "cura"] },
  { chave: "pascoa", rotulo: "Páscoa", padrao: /\bpascoa\b/, temas: ["páscoa", "salvação"] },
  { chave: "natal", rotulo: "Natal", padrao: /\bnatal\b/, temas: ["natal", "adoração"] },
  { chave: "vigilia", rotulo: "Vigília", padrao: /\bvigilia\b/, temas: ["avivamento", "intimidade"] },
  { chave: "jovens", rotulo: "Jovens", padrao: /\b(jovens|juventude)\b/, temas: ["avivamento", "celebração"] },
];

export type CultoHistorico = { id: string; data: string; nome: string; ocasiao: string | null; musicas: string[] };
export type TipoDoCulto = { chave: string; rotulo: string; temas: Tema[]; deduzido: boolean };

const tipoEscrito = (c: { nome: string; ocasiao: string | null }) => {
  const texto = normalizarNome(`${c.ocasiao ?? ""} ${c.nome}`);
  return TIPOS.find((t) => t.padrao.test(texto)) ?? null;
};

// "2º domingo": semana do mês + dia da semana.
function semanaDoMes(data: string): string {
  const dia = Number(data.slice(8, 10));
  return `${Math.ceil(dia / 7)}:${new Date(`${data}T00:00:00Z`).getUTCDay()}`;
}

/**
 * Tipo do culto: o que está escrito na ocasião ou no nome. Sem nada escrito, usa o costume da
 * própria igreja: se nessa semana do mês o culto quase sempre é de um tipo (2 ou mais registros
 * e pelo menos dois terços deles), assume esse tipo e avisa que deduziu.
 */
export function tipoDoCulto(culto: { data: string; nome: string; ocasiao: string | null }, historico: CultoHistorico[]): TipoDoCulto | null {
  const escrito = tipoEscrito(culto);
  if (escrito) return { chave: escrito.chave, rotulo: escrito.rotulo, temas: escrito.temas, deduzido: false };
  if (culto.ocasiao?.trim()) return null; // Ocasião própria ("Diaconato"): não adivinha outra.
  const semana = semanaDoMes(culto.data);
  const vizinhos = historico.flatMap((h) => (h.ocasiao?.trim() && semanaDoMes(h.data) === semana ? [tipoEscrito(h)] : []));
  for (const t of TIPOS) {
    const n = vizinhos.filter((v) => v === t).length;
    if (n >= 2 && n / vizinhos.length >= 2 / 3) return { chave: t.chave, rotulo: t.rotulo, temas: t.temas, deduzido: true };
  }
  return null;
}

// ---------------------------------------------------------------- notas

export type MusicaSugerivel = {
  id: string;
  titulo: string;
  artista: string | null;
  tomOriginal: string | null;
  clima: string | null;
  temas: string[];
  letra: string | null;
  bpm: number | null;
  situacao: Situacao;
};
export type Sugestao = { musica: MusicaSugerivel; ritmo: Ritmo | null; temas: string[]; motivos: string[]; nota: number };
export type Nova =
  | { origem: "repertorio"; musica: MusicaSugerivel; ritmo: Ritmo | null; temas: string[]; motivos: string[] }
  | { origem: "catalogo"; musica: MusicaCurada; ritmo: Ritmo; temas: string[]; motivos: string[] };

export const POR_LOTE = 8;
const MAX_MESMO_RITMO = 5;

const dias = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

// Desempate estável: muda de culto para culto, mas não a cada vez que a página abre.
function sorteio(semente: string): number {
  let h = 2166136261;
  for (let i = 0; i < semente.length; i++) h = Math.imul(h ^ semente.charCodeAt(i), 16777619);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

function haQuanto(d: number): string {
  if (d < 14) return d === 1 ? "há 1 dia" : `há ${d} dias`;
  if (d < 60) return `há ${Math.round(d / 7)} semanas`;
  return `há ${Math.round(d / 30)} meses`;
}

export type Pedido = {
  culto: { id: string; data: string; nome: string; ocasiao: string | null };
  /** Tema escolhido pelo líder para este culto; pesa mais que o tipo do culto. */
  tema?: Tema;
  /** Louvores em alta agora (lista externa); vazio quando a lista não respondeu. */
  emAlta?: { titulo: string; artista: string | null }[];
  /** 0 = primeiras opções; 1, 2... = "ver outras". */
  lote?: number;
};

export function sugerir(musicas: MusicaSugerivel[], historico: CultoHistorico[], pedido: Pedido) {
  const { culto, tema, lote = 0, emAlta = [] } = pedido;
  const outros = historico.filter((h) => h.id !== culto.id);
  const tipo = tipoDoCulto(culto, outros);
  const noCulto = new Set(historico.find((h) => h.id === culto.id)?.musicas ?? []);
  const umAnoAntes = mesesAntes(culto.data, 12);
  const temasDoTipo: Tema[] = tipo?.temas ?? [];

  // Cada culto conta uma vez por música (a mesma pode estar no setlist e nas cifras do documento).
  const usos = new Map<string, CultoHistorico[]>();
  for (const h of outros) for (const id of new Set(h.musicas)) usos.set(id, [...(usos.get(id) ?? []), h]);
  const doMesmoTipo = new Set(tipo ? outros.filter((h) => tipoDoCulto(h, outros)?.chave === tipo.chave).map((h) => h.id) : []);

  const combina = (temas: string[]): string[] => {
    if (tema && temas.includes(tema)) return [`tema ${ROTULO_TEMA[tema]}`];
    const t = temasDoTipo.find((x) => temas.includes(x));
    return t ? [`fala de ${ROTULO_TEMA[t]}`] : [];
  };

  const tocadas: Sugestao[] = [];
  const ineditas: { m: MusicaSugerivel; ritmo: Ritmo | null; temas: string[] }[] = [];
  for (const m of musicas) {
    if (noCulto.has(m.id) || !m.titulo) continue;
    const { ritmo, temas } = classificar(m);
    const u = usos.get(m.id) ?? [];
    const antes = u.filter((h) => h.data < culto.data);
    if (antes.length === 0) {
      if (u.length === 0) ineditas.push({ m, ritmo, temas });
      continue;
    }
    const noAno = antes.filter((h) => h.data >= umAnoAntes).length;
    const ultima = antes.reduce((a, h) => (h.data > a ? h.data : a), "");
    // Também evita repetir o que já está marcado num culto próximo, mesmo que ele venha depois.
    const perto = Math.min(...u.map((h) => Math.abs(dias(h.data, culto.data))));
    const noTipo = antes.filter((h) => doMesmoTipo.has(h.id)).length;
    const porTema = combina(temas);

    let nota = Math.min(6, 2 * Math.log2(1 + noAno));
    nota += perto < 10 ? -6 : perto < 21 ? -3 : perto < 35 ? -1 : perto <= 180 ? 1.5 : 0.5;
    nota += Math.min(3, 1.5 * noTipo);
    if (porTema.length > 0) nota += tema && temas.includes(tema) ? 6 : 2;
    if (m.situacao === "tirada" || m.situacao === "revisada") nota += 0.5;
    nota += sorteio(`${culto.id}:${m.id}`);

    tocadas.push({
      musica: m, ritmo, temas, nota,
      motivos: [
        noAno > 0 ? `${noAno}× no último ano` : `${antes.length}× no histórico`,
        `última ${haQuanto(dias(ultima, culto.data))}`,
        ...(noTipo > 0 ? [`já usada em ${tipo!.rotulo}`] : []),
        ...porTema,
      ],
    });
  }

  const lotes = montarLotes(tocadas.sort((a, b) => b.nota - a.nota));
  const atual = lotes.length > 0 ? lote % lotes.length : 0;

  // Novas: uma que já está no repertório e nunca foi tocada, e uma que a igreja ainda não tem.
  // Entre elas, as atuais vêm antes: um louvor antigo só aparece se for o que combina com o tema
  // pedido, ou em "Ver outras opções" e em Explorar.
  const anoDoCulto = Number(culto.data.slice(0, 4));
  const atualidade = (ano: number | null) => (ano === null ? 0 : anoDoCulto - ano <= 8 ? 4 : anoDoCulto - ano <= 12 ? 2 : 0);
  const notaNova = (temas: string[], id: string) =>
    (tema && temas.includes(tema) ? 8 : temasDoTipo.some((t) => temas.includes(t)) ? 3 : 0) + sorteio(`${culto.id}:nova:${id}`);
  const daCasa = ineditas
    .map((x) => ({
      x,
      n: notaNova(x.temas, x.m.id) + atualidade(anoConhecido(x.m)) +
        (x.m.situacao === "tirada" || x.m.situacao === "revisada" ? 0.5 : 0) + (x.temas.length > 0 ? 0.5 : 0),
    }))
    .sort((a, b) => b.n - a.n)
    .map(({ x }): Nova => ({ origem: "repertorio", musica: x.m, ritmo: x.ritmo, temas: x.temas, motivos: ["no repertório, nunca tocada", ...combina(x.temas)] }));
  const deFora = foraDoRepertorio(musicas)
    .map((c) => {
      const alta = emAlta.some((f) => mesmaMusica(c, f));
      return { c, alta, n: notaNova(c.temas, `${c.titulo}:${c.artista}`) + atualidade(c.ano) + (alta ? 1.5 : 0) };
    })
    .sort((a, b) => b.n - a.n)
    .map(({ c, alta }): Nova => ({
      origem: "catalogo", musica: c, ritmo: c.ritmo, temas: c.temas,
      motivos: ["a igreja ainda não tem", ...(alta ? ["em alta agora"] : []), ...combina(c.temas)],
    }));
  // Igreja sem histórico ainda: as novas seguram a tela sozinhas.
  const cada = tocadas.length === 0 ? 3 : 1;
  const fatia = (l: Nova[]) => (l.length === 0 ? [] : Array.from({ length: Math.min(cada, l.length) }, (_, i) => l[(lote * cada + i) % l.length]));

  return { tipo, sugestoes: lotes[atual] ?? [], novas: [...fatia(daCasa), ...fatia(deFora)], lotes: lotes.length };
}

/**
 * Grupos de 8 na ordem da nota, com duas regras: no máximo 5 do mesmo ritmo por grupo (para o
 * líder ter animadas e lentas à mão) e nunca duas versões do mesmo título no mesmo grupo.
 * Quem não coube vai para o próximo; se só sobrar um ritmo, o limite deixa de valer.
 */
function montarLotes(ordenadas: Sugestao[]): Sugestao[][] {
  const lotes: Sugestao[][] = [];
  let resto = ordenadas;
  while (resto.length > 0) {
    const lote: Sugestao[] = [];
    const cabe = (s: Sugestao, limitar: boolean) =>
      lote.length < POR_LOTE &&
      !lote.some((x) => normalizarNome(x.musica.titulo) === normalizarNome(s.musica.titulo)) &&
      (!limitar || !s.ritmo || lote.filter((x) => x.ritmo === s.ritmo).length < MAX_MESMO_RITMO);
    for (const limitar of [true, false]) for (const s of resto) if (!lote.includes(s) && cabe(s, limitar)) lote.push(s);
    lotes.push(lote.sort((a, b) => b.nota - a.nota));
    resto = resto.filter((s) => !lote.includes(s));
  }
  return lotes;
}
