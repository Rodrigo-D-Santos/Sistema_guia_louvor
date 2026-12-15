// Mesma importação de lib/db/importacao.ts, mas como um script SQL autocontido.
// Serve para aplicar pelo SQL Editor do Supabase (ou pelo conector), sem expor a
// senha do dono do banco em nenhuma máquina. Mesmas regras: só insere chaves
// novas, e partes/itens só dos registros criados nesta execução.
//
// Os dados vão num único literal JSON com delimitador $tag$ aleatório; nenhum
// valor é concatenado no SQL.

import { randomBytes } from "node:crypto";
import type { PlanoImportacao } from "../dominio/importacao";

export function gerarSqlImportacao(slugIgreja: string, plano: PlanoImportacao): string {
  if (!/^[a-z0-9-]+$/.test(slugIgreja)) throw new Error(`Slug inválido: ${slugIgreja}`);
  const json = JSON.stringify(plano);
  let tag = "";
  do tag = `imp_${randomBytes(6).toString("hex")}`; while (json.includes(`$${tag}$`));
  const dados = `$${tag}$${json}$${tag}$::jsonb`;
  const igreja = `(select id from igrejas where slug = '${slugIgreja}')`;

  return `-- Importação TomGuia para a igreja "${slugIgreja}". Pode rodar mais de uma vez.
begin;
do $v$ begin
  if ${igreja} is null then raise exception 'Igreja ${slugIgreja} não encontrada'; end if;
end $v$;

with novas as (
  insert into musicas (igreja_id, titulo, artista, tom_original, bpm, compasso, observacoes, chave_importacao)
  select ${igreja}, m.titulo, m.artista, m."tomOriginal", m.bpm, m.compasso, m.observacoes, m.chave
  from jsonb_to_recordset((${dados})->'musicas')
    as m(chave text, titulo text, artista text, "tomOriginal" text, bpm int, compasso text, observacoes text)
  on conflict (igreja_id, chave_importacao) do nothing
  returning id, igreja_id, chave_importacao
)
insert into musica_partes (igreja_id, musica_id, ordem, titulo, conteudo)
select n.igreja_id, n.id, p.ordem, p.titulo, p.conteudo
from novas n
join jsonb_array_elements((${dados})->'musicas') as m(j) on m.j->>'chave' = n.chave_importacao
cross join jsonb_to_recordset(m.j->'partes') as p(ordem int, titulo text, conteudo text);

with novos as (
  insert into cultos (igreja_id, data, nome, ocasiao, observacoes, link_documento, chave_importacao)
  select ${igreja}, c.data, c.nome, c.ocasiao, c.observacoes, c."linkDocumento", c.chave
  from jsonb_to_recordset((${dados})->'cultos')
    as c(chave text, data date, nome text, ocasiao text, observacoes text, "linkDocumento" text)
  on conflict (igreja_id, chave_importacao) do nothing
  returning id, igreja_id, chave_importacao
)
insert into culto_itens (igreja_id, culto_id, fonte, posicao, titulo_registrado, musica_id)
select n.igreja_id, n.id, i.fonte::fonte_item_culto, i.posicao, i."tituloRegistrado", mu.id
from novos n
join jsonb_array_elements((${dados})->'cultos') as c(j) on c.j->>'chave' = n.chave_importacao
cross join jsonb_to_recordset(c.j->'itens') as i(fonte text, posicao int, "tituloRegistrado" text, "musicaChave" text)
left join musicas mu on mu.igreja_id = n.igreja_id and mu.chave_importacao = i."musicaChave";

commit;
`;
}
