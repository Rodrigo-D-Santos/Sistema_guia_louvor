// Ciclo de vida do culto depois de montado (RF-10, RF-16, RF-27) e preparação da música para
// tocar (RF-14, RF-22, RF-23). Funções puras: nada de banco nem de Next.js aqui.

import { z } from "zod";
import { formatarData } from "./datas";
import { rotuloFuncao } from "./escala";
import type { TonsDaPessoa } from "./tons-pessoa";

// ---------------------------------------------------------------- aviso para a equipe (RF-27)

export type DadosAviso = {
  nome: string;
  data: string;
  ocasiao: string | null;
  responsavel: string | null;
  itens: { titulo: string; tom: string | null; cantor: string | null; situacao?: string | null }[];
  escala: { funcao: string; nome: string }[];
  link: string;
};

/**
 * Texto pronto para mandar no grupo da equipe (WhatsApp ou outro). O app não envia nada sozinho:
 * quem está à frente escolhe para quem mandar. Assim não há custo, número de telefone guardado
 * nem risco de mensagem automática indesejada.
 */
export function textoAviso(d: DadosAviso): string {
  const linhas: string[] = [];
  linhas.push(`*${d.nome}* · ${formatarData(d.data)}${d.ocasiao && !d.nome.includes(d.ocasiao) ? ` · ${d.ocasiao}` : ""}`);
  if (d.responsavel) linhas.push(`À frente: ${d.responsavel}`);
  if (d.itens.length > 0) {
    linhas.push("", "*Músicas*");
    d.itens.forEach((item, i) => {
      const extra = [item.tom ? `tom ${item.tom}` : null, item.cantor, item.situacao].filter(Boolean).join(" · ");
      linhas.push(`${i + 1}. ${item.titulo}${extra ? ` (${extra})` : ""}`);
    });
  }
  if (d.escala.length > 0) {
    linhas.push("", "*Escala*");
    const porFuncao = new Map<string, string[]>();
    for (const e of d.escala) porFuncao.set(e.funcao, [...(porFuncao.get(e.funcao) ?? []), e.nome]);
    for (const [funcao, nomes] of porFuncao) linhas.push(`${rotuloFuncao(funcao)}: ${nomes.join(", ")}`);
  }
  linhas.push("", `Cifras, letras e tons no app: ${d.link}`);
  return linhas.join("\n");
}

/** Link do WhatsApp que abre a conversa com o texto preenchido (a pessoa escolhe o grupo). */
export function linkWhatsapp(texto: string): string {
  return `https://wa.me/?text=${encodeURIComponent(texto)}`;
}

// ---------------------------------------------------------------- encerrar culto (RF-16)

export type ItemEncerrado = {
  pessoaId: string | null;
  musicaId: string | null;
  titulo: string;
  cantor: string | null;
  tomExecutado: string | null;
};

export type SugestaoHabitual = {
  pessoaId: string;
  musicaId: string;
  titulo: string;
  cantor: string;
  tom: string;
  habitual: string | null;
  motivo: "sem_habitual" | "repetiu";
};

/**
 * Depois do culto encerrado: para quem cantou, sugerir atualizar o tom habitual quando
 * - a pessoa ainda não tem habitual nessa música; ou
 * - cantou neste tom de novo (a vez anterior foi no mesmo tom) e ele é diferente do habitual.
 * Nunca muda sozinho: o habitual só muda por ação explícita (SPEC-0002).
 * `tons` deve conter o histórico SEM o culto que está sendo encerrado.
 */
export function sugestoesDeHabitual(itens: ItemEncerrado[], tons: Map<string, TonsDaPessoa>): SugestaoHabitual[] {
  const sugestoes: SugestaoHabitual[] = [];
  const vistos = new Set<string>();
  for (const item of itens) {
    if (!item.pessoaId || !item.musicaId || !item.tomExecutado) continue;
    const chave = `${item.pessoaId}:${item.musicaId}`;
    if (vistos.has(chave)) continue;
    vistos.add(chave);
    const historico = tons.get(chave);
    const habitual = historico?.habitual ?? null;
    if (habitual === item.tomExecutado) continue;
    const anterior = historico?.historico[0]?.tom ?? null;
    const motivo = habitual === null ? "sem_habitual" : anterior === item.tomExecutado ? "repetiu" : null;
    if (!motivo) continue;
    sugestoes.push({
      pessoaId: item.pessoaId,
      musicaId: item.musicaId,
      titulo: item.titulo,
      cantor: item.cantor ?? "",
      tom: item.tomExecutado,
      habitual,
      motivo,
    });
  }
  return sugestoes;
}

// ---------------------------------------------------------------- temas (RF-23)

/**
 * Temas digitados separados por vírgula ("Cruz, Espírito Santo, ceia") viram uma lista limpa:
 * minúsculas, sem espaços sobrando, sem repetição. Cada igreja cria as suas etiquetas.
 */
export function normalizarTemas(entrada: string | string[] | null | undefined): string[] {
  const partes = Array.isArray(entrada) ? entrada : String(entrada ?? "").split(/[,;\n]/);
  const limpos = partes
    .map((t) => t.trim().replace(/\s+/g, " ").toLocaleLowerCase("pt-BR"))
    .filter((t) => t.length > 0)
    .map((t) => t.slice(0, 40));
  return [...new Set(limpos)].slice(0, 15);
}

/** Temas usados no repertório, do mais comum para o menos (para os filtros). */
export function temasDoRepertorio(musicas: { temas: string[] }[]): { tema: string; vezes: number }[] {
  const contagem = new Map<string, number>();
  for (const m of musicas) for (const t of m.temas) contagem.set(t, (contagem.get(t) ?? 0) + 1);
  return [...contagem]
    .map(([tema, vezes]) => ({ tema, vezes }))
    .sort((a, b) => b.vezes - a.vezes || a.tema.localeCompare(b.tema, "pt-BR"));
}

export const CLIMAS = ["animada", "lenta"] as const;
export const esquemaClima = z.preprocess(
  (v) => (typeof v === "string" && v.trim() === "" ? null : v),
  z.enum(CLIMAS, { message: "Clima inválido." }).nullable(),
).default(null);

// ---------------------------------------------------------------- ouvir no app (RF-22)

export type Player = { fonte: "YouTube" | "Spotify" | "Deezer"; src: string; altura: number };

/**
 * Player oficial incorporado a partir de um link já salvo. Só monta endereços de embed dos
 * próprios serviços (nenhum áudio passa pelo nosso servidor, RNF-10). Link desconhecido → null.
 */
export function playerDe(link: string | null | undefined): Player | null {
  if (!link) return null;
  let url: URL;
  try {
    url = new URL(link);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname.replace(/^www\.|^m\.|^music\./, "");
  const id = (v: string | null | undefined, padrao: RegExp) => (v && padrao.test(v) ? v : null);

  if (host === "youtube.com" || host === "youtu.be") {
    const bruto =
      host === "youtu.be"
        ? url.pathname.slice(1)
        : url.searchParams.get("v") ?? url.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1];
    const video = id(bruto, /^[A-Za-z0-9_-]{11}$/);
    return video ? { fonte: "YouTube", src: `https://www.youtube-nocookie.com/embed/${video}`, altura: 220 } : null;
  }
  if (host === "open.spotify.com") {
    const m = url.pathname.match(/^\/(?:intl-[a-z-]+\/)?(track|album|playlist)\/([A-Za-z0-9]+)/);
    return m ? { fonte: "Spotify", src: `https://open.spotify.com/embed/${m[1]}/${m[2]}`, altura: 152 } : null;
  }
  if (host === "deezer.com") {
    const m = url.pathname.match(/^\/(?:[a-z]{2}\/)?(track|album|playlist)\/(\d+)/);
    return m ? { fonte: "Deezer", src: `https://widget.deezer.com/widget/auto/${m[1]}/${m[2]}`, altura: 152 } : null;
  }
  return null;
}

/** O primeiro player possível entre os links da música, na ordem de preferência. */
export function melhorPlayer(links: (string | null | undefined)[]): Player | null {
  for (const l of links) {
    const p = playerDe(l);
    if (p) return p;
  }
  return null;
}
