// Importação do inventário de músicas e do histórico de cultos (extração do
// Google Doc "Músicas"). Função pura: recebe o conteúdo dos arquivos e devolve
// um plano do que gravar. Quem grava é lib/db/importacao.ts.
//
// Regras:
// - A cifra em graus é copiada exatamente como escrita (sem conversão, ADR-0005).
// - Cada registro recebe uma "chave de importação" estável, para que rodar a
//   importação de novo não duplique nada.
// - Itens de culto só apontam para uma música quando a correspondência é única;
//   senão ficam só com o título registrado (nada de adivinhar).

import { interpretarTom } from "./tom";

// ---------------------------------------------------------------------------
// Formato de entrada
// ---------------------------------------------------------------------------

export type ParteInventario = { titulo: string; graus: string[] };

export type MusicaInventario = {
  ordem: number;
  titulo_atual: string;
  nome: string;
  artista?: string;
  artista_sugerido?: string;
  tom_original?: string;
  tons_de_quem_canta?: string[];
  compasso_bpm?: string;
  problemas?: string[];
  cultos_com_cifra?: string[];
  notas_sob_titulo?: string[];
  partes: ParteInventario[];
};

export type Inventario = { fonte?: string; lido_em?: string; musicas: MusicaInventario[] };

// ---------------------------------------------------------------------------
// Plano de gravação
// ---------------------------------------------------------------------------

export type MusicaPlano = {
  chave: string;
  titulo: string;
  artista: string | null;
  tomOriginal: string | null;
  bpm: number | null;
  compasso: string | null;
  observacoes: string | null;
  partes: { ordem: number; titulo: string; conteudo: string }[];
};

export type ItemCultoPlano = {
  fonte: "setlist" | "cifra";
  posicao: number;
  tituloRegistrado: string;
  /** Chave da música no plano, quando a correspondência é única. */
  musicaChave: string | null;
};

export type CultoPlano = {
  chave: string;
  data: string;
  nome: string;
  ocasiao: string | null;
  observacoes: string | null;
  linkDocumento: string | null;
  itens: ItemCultoPlano[];
};

export type PlanoImportacao = { musicas: MusicaPlano[]; cultos: CultoPlano[]; avisos: string[] };

// ---------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------

/** Para comparar títulos: sem acento, minúsculo, espaços simples. Nunca é gravado. */
export function normalizarTitulo(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

const vazio = (v: string | undefined | null) => (v ?? "").trim() === "";

/** "(4/4 - 112 BPM)" → { compasso: "4/4", bpm: 112 }. O que não reconhecer vira nulo. */
export function interpretarCompassoBpm(texto: string | undefined): { compasso: string | null; bpm: number | null } {
  if (vazio(texto)) return { compasso: null, bpm: null };
  const compasso = texto!.match(/\b(\d{1,2}\/\d{1,2})\b/)?.[1] ?? null;
  const bpmLido = texto!.match(/(\d{2,3})\s*bpm/i)?.[1];
  const bpm = bpmLido && Number(bpmLido) >= 20 && Number(bpmLido) <= 300 ? Number(bpmLido) : null;
  return { compasso, bpm };
}

/** CSV simples (RFC 4180): vírgula, aspas duplas, quebras de linha dentro de aspas. */
export function lerCsv(texto: string): Record<string, string>[] {
  const linhas: string[][] = [];
  let campo = "";
  let linha: string[] = [];
  let aspas = false;
  const s = texto.replace(/^﻿/, "");
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (aspas) {
      if (c === '"' && s[i + 1] === '"') { campo += '"'; i++; }
      else if (c === '"') aspas = false;
      else campo += c;
    } else if (c === '"') aspas = true;
    else if (c === ",") { linha.push(campo); campo = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && s[i + 1] === "\n") i++;
      linha.push(campo); campo = "";
      if (linha.some((v) => v !== "")) linhas.push(linha);
      linha = [];
    } else campo += c;
  }
  linha.push(campo);
  if (linha.some((v) => v !== "")) linhas.push(linha);
  const [cabecalho, ...dados] = linhas;
  if (!cabecalho) return [];
  return dados.map((valores) => Object.fromEntries(cabecalho.map((nome, i) => [nome.trim(), valores[i] ?? ""])));
}

const separarLista = (texto: string) =>
  texto.split(";").map((t) => t.trim()).filter((t) => t !== "");

/** "Te Esperamos (Salvaon)" → "Te Esperamos": o parêntese final costuma ser o artista. */
const semParenteseFinal = (t: string) => t.replace(/\s*\([^)]*\)\s*$/, "").trim();

// ---------------------------------------------------------------------------
// Plano
// ---------------------------------------------------------------------------

export function planejarImportacao(inventario: Inventario, historicoCsv: string): PlanoImportacao {
  const avisos: string[] = [];
  const musicas: MusicaPlano[] = [];
  // Para ligar itens de culto: chave → nome normalizado e datas em que a cifra apareceu.
  const indice: { chave: string; nomes: Set<string>; datas: Set<string> }[] = [];
  const ocorrencias = new Map<string, number>();

  for (const m of inventario.musicas) {
    if ((m.problemas ?? []).some((p) => p.startsWith("DUPLICADA"))) {
      avisos.push(`Ignorada a entrada ${m.ordem} ("${m.titulo_atual}"): marcada como DUPLICADA na fonte.`);
      continue;
    }
    const base = normalizarTitulo(m.titulo_atual);
    const n = (ocorrencias.get(base) ?? 0) + 1;
    ocorrencias.set(base, n);
    const chave = `inventario:${base}${n > 1 ? `#${n}` : ""}`;

    let tomOriginal: string | null = null;
    if (!vazio(m.tom_original)) {
      tomOriginal = interpretarTom(m.tom_original!)?.texto ?? null;
      if (!tomOriginal) avisos.push(`Tom original não reconhecido em "${m.titulo_atual}": "${m.tom_original}" (ficou vazio).`);
    }

    const { compasso, bpm } = interpretarCompassoBpm(m.compasso_bpm);
    const observacoes = [
      ...(m.tons_de_quem_canta ?? []).map((t) => t.trim()),
      ...(m.notas_sob_titulo ?? []).map((t) => t.trim().replace(/^<(.*)>$/, "$1")),
    ].filter((t) => t !== "");

    const artista = !vazio(m.artista) ? m.artista!.trim() : !vazio(m.artista_sugerido) ? m.artista_sugerido!.trim() : null;

    musicas.push({
      chave,
      titulo: m.nome.trim(),
      artista,
      tomOriginal,
      bpm,
      compasso,
      observacoes: observacoes.length ? observacoes.join("\n") : null,
      // Graus intocados: as linhas são unidas por quebra de linha, sem trim nem troca de símbolo.
      partes: m.partes.map((p, i) => ({ ordem: i + 1, titulo: p.titulo.trim(), conteudo: p.graus.join("\n") })),
    });
    // Formas de citar a música num culto: "Nome", "Nome - Artista" ou o título do doc sem o tom.
    const nomes = new Set([m.nome, artista ? `${m.nome} - ${artista}` : "", m.titulo_atual.replace(/\s*\(tom original[^)]*\)\s*$/i, "")]
      .filter((t) => t.trim() !== "")
      .map(normalizarTitulo));
    indice.push({ chave, nomes, datas: new Set(m.cultos_com_cifra ?? []) });
  }

  const ligar = (titulo: string, data: string): string | null => {
    const nome = normalizarTitulo(semParenteseFinal(titulo));
    const porNome = indice.filter((x) => x.nomes.has(nome));
    if (porNome.length === 1) return porNome[0].chave;
    // Mais de uma versão com o mesmo nome: desempata pela data em que a cifra apareceu.
    const naData = porNome.filter((x) => x.datas.has(data));
    return naData.length === 1 ? naData[0].chave : null;
  };

  const cultos: CultoPlano[] = [];
  const chavesCulto = new Map<string, number>();
  for (const linha of lerCsv(historicoCsv)) {
    const data = (linha.data ?? "").trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) {
      avisos.push(`Linha de culto ignorada: data inválida "${linha.data}".`);
      continue;
    }
    const nome = linha.documento?.trim() || `Culto ${data}`;
    const link = linha.link?.trim() || null;
    const base = `culto:${link ?? `${data}:${normalizarTitulo(nome)}`}`;
    const n = (chavesCulto.get(base) ?? 0) + 1;
    chavesCulto.set(base, n);
    const chave = n > 1 ? `${base}#${n}` : base;

    const itens: ItemCultoPlano[] = [];
    for (const [fonte, coluna] of [["setlist", "setlist_escrito"], ["cifra", "musicas_com_cifra"]] as const) {
      separarLista(linha[coluna] ?? "").forEach((titulo, i) => {
        const musicaChave = ligar(titulo, data);
        if (!musicaChave && fonte === "cifra") avisos.push(`${data}: "${titulo}" não corresponde a uma única música do inventário.`);
        itens.push({ fonte, posicao: i + 1, tituloRegistrado: titulo, musicaChave });
      });
    }

    cultos.push({
      chave,
      data,
      nome,
      ocasiao: linha.ocasiao?.trim() || null,
      observacoes: linha.observacoes?.trim() || null,
      linkDocumento: link,
      itens,
    });
  }

  return { musicas, cultos, avisos };
}
