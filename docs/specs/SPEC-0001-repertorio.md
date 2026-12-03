# SPEC-0001 — repertório e versões

**Status:** rascunho. **Requisitos:** RF-01, RF-02, RF-09. **Regras:** RN-01, RN-02, RN-13, RN-14.

## Objetivo

Cadastrar repertório sem repetir composições para cada culto e identificar a referência que a equipe deve seguir.

## Fluxo proposto

1. Criar música com título.
2. Criar uma versão com rótulo suficiente para identificá-la; pode ser “versão local”.
3. Informar opcionalmente intérprete/referência, tom original, observações e URLs.
4. Buscar a música e selecionar a versão ao montar o culto.

O cadastro não depende de catálogo externo nem de URL. Título não é identificador único.

## Critérios de aceite

- Dado título e referência válidos, salvar e recuperar a versão.
- Dadas duas composições homônimas, manter IDs distintos e mostrar contexto suficiente para diferenciá-las.
- Dadas duas versões da mesma música, selecioná-las separadamente.
- Sem tom original informado, exibir “não informado”, sem inventar valor.
- Buscar sem distinção de caixa/acentos é proposta de usabilidade a validar.
- Com link indisponível, continuar acessando metadados e notas locais.
- Arquivar música/versão preserva itens históricos que a utilizam.

## Erros e limites

Título ou rótulo em branco deve produzir erro compreensível. URL inválida deve ser rejeitada sem perder os demais campos editados. Limites de tamanho e política de URLs serão especificados na implementação; aceitar somente protocolos apropriados para links externos.

Não fazer scraping, baixar áudio ou importar letras como efeito do cadastro de um link. Não incorporar páginas automaticamente.

## Pendências

Q-07, Q-09, Q-10 e pesquisa sobre referências. Nenhuma integração oficial foi confirmada.
