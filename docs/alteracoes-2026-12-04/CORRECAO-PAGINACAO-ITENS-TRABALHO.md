# Correção: paginação da lista de Itens de Trabalho (solicitação 65)

Versão **2026.11.2.0.2** (sobre a 2026.11.2.0.1). Só front, sem mudança de backend nem de banco.
Ramo `patch-04-12-paginacao-itens-trabalho`. Implantação: build `--mode nginx` copiado para o `root` do nginx.

## Problema

Depois de "Voltar" de um documento, os botões Anterior e Próxima da lista de Itens de Trabalho
não saíam da página do item; era preciso listar de novo pelo menu.

As telas de documento voltam para `/itens-trabalho?targetItemId=<id>`. Em `ItemTrabalhoList.jsx`, o
efeito que leva a lista à página do item dependia de `itensOrdenados`, que muda a cada desenho
(`itensFiltrados` é montado sem `useMemo`). O efeito rodava a cada desenho e devolvia a página do
item depois de qualquer troca de página, filtro, busca ou ordenação, enquanto o `targetItemId`
estivesse no endereço.

## Correção

`frontend/src/pages/ItemTrabalhoList.jsx`, efeito do `targetItemId`:

- um `useRef` guarda o id já tratado; o efeito age uma vez por `targetItemId`;
- só age depois que a lista chega do servidor (`loading` falso); se o item não estiver na lista, o id
  é dado como tratado e nada acontece;
- o destaque da linha (comparação com `targetItemId`) continua igual.

O `targetItemId` **fica** no endereço (a retirada era opcional): assim o F5 repete a ida à página do
item e o destaque, e não foi preciso guardar o id à parte. O salvamento da página em
`sessionStorage` não mudou.

## Roteiro de teste

1. Abrir a lista pelo menu: Anterior/Próxima funcionam.
2. Abrir um documento de um item que esteja na página 2 ou além e clicar em "Voltar": a lista abre
   na página do item, rola até ele e a linha fica destacada.
3. Em seguida, clicar em Próxima e Anterior várias vezes: a página muda e não volta sozinha.
4. Na mesma tela, mudar um filtro (ou a busca) e ordenar por uma coluna: a lista não volta para a
   página do item.
5. Voltar de um documento de outro item: a lista vai para a página do novo item.
6. F5 com `targetItemId` no endereço: igual ao passo 2.
