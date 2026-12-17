// Permissões por papel (ADR-0004). As telas e o servidor perguntam por uma
// AÇÃO, nunca pelo nome do papel: mudar o que um papel pode fazer é mexer só aqui.

import type { Papel } from "../db/schema";

export type Acao =
  | "ver_equipe"
  | "editar_repertorio" // cadastrar/editar músicas, graus, BPM
  | "editar_letras"
  | "editar_tom_item" // ajustar tom de um item de culto
  | "montar_culto" // criar, publicar e encerrar culto
  | "montar_escala"
  | "administrar"; // convidar, definir papéis, configurações

const PERMISSOES: Record<Papel, readonly Acao[]> = {
  administrador: ["ver_equipe", "editar_repertorio", "editar_letras", "editar_tom_item", "montar_culto", "montar_escala", "administrar"],
  lider: ["ver_equipe", "editar_repertorio", "editar_letras", "editar_tom_item", "montar_culto", "montar_escala"],
  musico: ["ver_equipe", "editar_repertorio", "editar_tom_item"],
  cantor: ["ver_equipe", "editar_letras", "editar_tom_item"],
  leitor: ["ver_equipe"],
};

export function pode(papel: Papel, acao: Acao): boolean {
  return PERMISSOES[papel].includes(acao);
}

export class SemPermissao extends Error {
  constructor(acao: Acao) {
    super(`Seu papel nesta igreja não permite: ${acao}.`);
    this.name = "SemPermissao";
  }
}

export function exigirPermissao(papel: Papel, acao: Acao): void {
  if (!pode(papel, acao)) throw new SemPermissao(acao);
}
