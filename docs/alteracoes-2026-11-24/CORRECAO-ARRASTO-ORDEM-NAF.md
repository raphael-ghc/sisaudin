# Correção: arrasto entre tabelas, ordem dos itens e NA-F

Data: 24/11/2026. Backend + front + 1 coluna nova (criada sozinha na subida, `ddl-auto=update`). Aplicada aqui, testada pela API numa cópia do banco; ainda não homologada.

Corrige os três defeitos confirmados na etapa 0 (`RESULTADO-ETAPA-0.md`). Pode ir para produção antes do plano dos papéis de trabalho (`PLANO-ANEXOS-POR-ID.md`), que parte dela.

## O que mudou para quem usa

1. **Arrastar uma informação para as constatações (ou o contrário)** cria um item novo no documento e não mexe mais em nenhum outro documento.
   - Antes, o sistema gravava por cima do item de **outro relatório** que tinha o mesmo número interno: ele mudava de relatório e perdia título e texto.
   - Ao arrastar para as informações uma constatação com recomendações, aparece o aviso "Esta constatação tem N recomendação(ões). Ao virar informação, elas serão excluídas. Continuar?".
2. **A ordem arrastada é gravada** em todas as listas dos quatro documentos.
   - Antes, o RAI-P e a NA-P não gravavam a ordem de nada (informações, constatações e recomendações), e nenhum documento gravava a ordem das recomendações. Ao reabrir, voltava a ordem de criação.
3. **Recomendação levada para outra constatação** fica na posição em que foi solta e mantém tudo (texto, dados, reportes nos finais).
4. **A NA-F é criada a partir da NA-P do item**, com introdução, textos iniciais, informações, constatações, recomendações, anexos de texto e gerências, na mesma ordem. Ela herda o número e o ano da NA-P.
   - Antes, ela copiava o RAI-P, que não existe em item de nota, e nascia vazia e sem número.
   - Sem NA-P (criação com justificativa), a NA-F nasce vazia, com o próximo número da sequência das notas. Ela nunca copia o RAI-P.

## Regras no backend

A mesclagem das listas ficou numa rotina só, `MesclaItensDocumento`, usada pelos serviços do RAI-P, RAI-F, NA-P e NA-F (informações, constatações, recomendações, reportes e anexos adicionais):

- Um id só atualiza o item que **já está naquela lista do documento**. Id de fora vira item novo. Isso protege também contra chamadas à API feitas sem a tela.
- Exceção: recomendação com id de **outra constatação do mesmo documento** é movida e mantém o id (e os reportes). Funciona mesmo se a constatação de origem for excluída no mesmo salvamento.
- A ordem gravada é a posição na lista recebida (base 0; anexos adicionais, base 1, como antes).
- Na leitura, as listas vêm por `ordem` e depois pelo id. Itens antigos (ordem vazia) aparecem na ordem de hoje; o primeiro salvamento do documento grava a ordem.
- A rota `POST /api/notas-final/create-from-preliminar/{item}` devolve a NA-F existente em vez de criar outra.

## Arquivos

Backend:
- novo `service/cadastroBasico/MesclaItensDocumento.java`;
- `RelatorioPreliminarService`, `RelatorioFinalService`, `NotaPreliminarService`, `NotaFinalService` (mesclagem; o RAI-F e a NA-F também gravam a ordem ao copiar o preliminar); `NotaFinalController`;
- entidades: `ordem` em `RelatorioPreliminarRecomendacao` (coluna nova) e `NotaPreliminarRecomendacao` (a coluna já existia no banco, sem uso); `@OrderBy("ordem ASC, id ASC")` nas recomendações das quatro constatações e nas informações e constatações dos quatro documentos.

Front (`src/pages`), no arrasto entre informação e constatação (o item vai com id provisório, ou seja, como novo; e o aviso acima):
- `RelatorioPreliminar.jsx`, `RelatorioFinal.jsx`, `NotaPreliminar.jsx`, `NotaFinal.jsx`;
- `NotaTecnica.jsx` e `Parecer.jsx`, que repetem o mesmo código de arrasto (os serviços deles não foram mudados).

Banco: 1 comando de estrutura na subida, `ALTER TABLE relatorio_recomendacao ADD COLUMN ordem int`.

## Testes feitos (24/11)

Cópia descartável do banco local (`sisaudin_teste24`, apagada ao fim), backend na porta 8091, chamadas iguais às das telas (`teste-correcao.mjs`). 33 verificações, todas certas:

| # | Teste | Resultado |
|---|---|---|
| 1 | RAI-P do IT-79: informação 29 para as constatações (como a tela nova envia) | virou constatação nova; a constatação 29 do IT-52 ficou intacta, com 14 constatações no RAI-P dela |
| 2 | O mesmo mandando o id antigo (tela sem a correção) e uma recomendação com id de outro documento | os itens do IT-52 ficaram intactos; os dois foram gravados como novos no IT-79 |
| 3 | RAI-P do IT-43: inverter informações e constatações; levar a recomendação 76 para o fim da 56 e inverter as outras | todas as ordens gravadas; a 76 ficou por último na 56 |
| 4 | Levar a recomendação da constatação 57 para a 55 e excluir a 57 no mesmo salvamento | a recomendação sobreviveu, em primeiro na 55 |
| 5 | NA-P do IT-56: inverter constatações e mover recomendação | ordem gravada; recomendação em primeiro no destino |
| 6 | RAI-F do IT-35: recomendação 47, com 2 reportes, para a 2ª posição da constatação 43 | posição gravada, reportes mantidos |
| 7 | NA-F do IT-55 (NA-P 02/2025) | criada com número 02/2025, introdução e a constatação com as 3 recomendações da NA-P; a rota de criação não duplica |
| 8 | NA-F do IT-79 (só tem RAI) | nasce vazia, com número próprio (10/2026) |

Também: o front compila (`vite build`). Não houve teste pela tela; os casos ARR-01 a ARR-04 e ROT-02 do `TESTES-SISTEMA.html` cobrem isso na homologação.

## NA-F já criadas com o defeito

A correção vale para as NA-F criadas daqui em diante. `verificar-nota-final.sql` (só leitura) lista as NA-F sem número, sem NA-P ou vazias. No banco local não aparece nenhuma. Em produção, a área decide caso a caso: excluir e criar de novo, ou só acertar o número (o script traz o exemplo).

`verificar-itens-sobrescritos.sql` continua valendo para saber se o arrasto já estragou algum documento em produção. A correção impede casos novos, mas não recupera os antigos; para isso só o backup.

## Implantação

- Backend e front juntos. Um sem o outro já protege os dados (o backend recusa sobrescrever; a tela não manda o id), mas o aviso ao arrastar constatação com recomendações só vem com o front.
- Nenhum script antes ou depois. Backup do banco antes, como sempre.
- No código deste repositório, a correção está junto das entregas de 18/11 e 19/11, que mexem nas mesmas telas. Para levá-la sozinha, aplique sobre o código de produção:
  - no backend, os arquivos listados acima (não dependem do PDF);
  - nas telas, só o trecho do arrasto (`let newItem = { ...draggedItem, id: Date.now() }`, o `delete newItem.recomendacoes` e o aviso antes de tirar o item da lista).

## Plano de volta

Voltar o JAR e o `dist` anteriores. A coluna `ordem` de `relatorio_recomendacao` pode ficar: a versão antiga não a usa. Com a versão antiga, o defeito do arrasto volta.
