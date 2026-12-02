# Regras de negócio — Sisaudin 2026.11.2

| | |
|---|---|
| Versão do sistema | 2026.11.2 |
| Documentos relacionados | `REQUISITOS-2026.11.2.md` (requisitos RF/RNF), `CASOS-TESTE-2026.11.2.md` |
| Decisões da área | 18/11, 19/11, 24/11, 26/11 e 30/11/2026 (registradas nos planos de `docs/alteracoes-2026-11-*`) |

Cada regra traz a decisão de origem e onde ela está no sistema, para quem precisar conferir ou mudar. As regras das versões anteriores (RAI/REAI, numeração dos relatórios, Planejamento e Matriz) continuam valendo e não são repetidas aqui. Elas estão no `CLAUDE.md` e nas pastas de cada entrega.

## 1. Documento oficial e PDF

**RN-01. Documento oficial.** O documento oficial é o PDF do botão "Gerar PDF no Servidor". A impressão do navegador (Ctrl+P) é só uma alternativa: não leva a folha timbrada e pode ter outra paginação. O PDF é montado a partir da própria prévia da tela, sem uma segunda montagem à parte.
*Origem:* decisão de 18/11. *No sistema:* `utils/documentoPdf.js` (`gerarPdfServidor`), `PdfGeneratorService`.

**RN-02. Folha timbrada.**
- Todas as páginas do PDF levam o logotipo do GHC no alto e a faixa "www.ghc.com.br" no pé.
- A capa dos relatórios e das notas não leva a folha timbrada e mantém o próprio logotipo.
- Documentos sem capa (SAI, OS, CA, Planejamento, Reunião e Visita) têm a folha timbrada desde a primeira página.

*Origem:* decisões de 18/11. *No sistema:* desenhada pelo PDFBox no `PdfGeneratorService`.

**RN-03. Numeração de páginas.** A capa e a nota introdutória contam no total de páginas (o Y de "Página X de Y"), mas não mostram o número. O número aparece a partir do sumário.
*Origem:* decisão de 18/11.

**RN-04. "Versão Preliminar".** O rodapé mostra "Versão Preliminar" à esquerda só nas versões preliminares: NA-P, RAI-P e REAI-P (inclusive na nota introdutória). Nos demais documentos, o rodapé tem só "Página X de Y" e a faixa.
*Origem:* decisão de 18/11.

**RN-05. Versões finais.** As versões finais não levam "Versão Final" no rodapé.
*Origem:* decisão de 18/11.

**RN-06. Sumário.**
- O número de página do sumário é a página em que o título caiu no PDF.
- O sumário é ligado ao título pelo identificador interno, não pelo texto.
- Na tela, a paginação ainda não existe, e os números aparecem como "–".

*Origem:* 18/11.

**RN-07. Tamanhos de letra.** São iguais no editor, na prévia e no PDF:

| Elemento | Tamanho |
|---|---|
| Texto | 12 |
| Títulos de seção | 14 |
| Texto dentro de tabela | 10 |
| Título de figura e de tabela | 12, centralizado, em negrito |
| Linha "Fonte:" de figura e de tabela | 8 |
| Nota de rodapé | 10 |
| Citação longa | menor que o texto |
| Títulos da capa | fora desta regra |

A fonte é a Calibri.
*Origem:* decisões de 18/11 e 19/11.

**RN-08. Margens do PDF.**
- Topo: 30 mm. Base: 26 mm. Laterais: 15 mm.
- Topo e base reservam o espaço do logotipo e do rodapé. Margens menores esbarram neles.
- Com nota de rodapé, a margem de baixo aumenta, para a nota ficar entre o texto e o rodapé sem cobri-lo.

*Origem:* 18/11. As laterais foram decididas em 26/11; antes eram 30 mm e 20 mm (ABNT). *No sistema:* `PdfGeneratorService` e `@page` do `documento.css`, que precisam ficar iguais.

**RN-09. Quebras automáticas.**
- Um título não fica sozinho no fim da página: vai para a página seguinte com o texto.
- Não são partidos entre páginas: linha de tabela, figura, quadro do Anexo A (Plano de Ação), recomendação, assinatura e citação longa.
- Nos relatórios e notas, a capa, a nota introdutória e o sumário ficam cada um na sua página.

*Origem:* 18/11.

## 2. Espaçamento e edição

**RN-10. Espaçamento e ABNT.**
- Espaço simples entre linhas e 1,5 linha entre parágrafos, sem espaço extra antes ou depois.
- O espaço entre parágrafos é automático. A linha em branco digitada aparece no editor, na prévia e no PDF do mesmo jeito (02/12; antes era escondida na prévia e no PDF, e não no editor).
- Texto justificado. O recuo de 1,25 cm na primeira linha não é automático (02/12): quem edita liga pelo botão de recuo do editor, parágrafo a parágrafo.
- O editor, a prévia e o PDF mostram os mesmos parágrafos com o mesmo espaçamento.
- Citação longa recuada 4 cm, com espaço simples, sem itálico nem quadro.
- Numeração progressiva sem ponto depois do número ("1 INTRODUÇÃO", "2.1 OBJETIVO DA AUDITORIA").
- Prevalecem as decisões de 18/11 quando conflitam com a ABNT: fonte, tamanhos de título e fonte de figura, numeração a partir do sumário, capa na contagem, topo e base.

*Origem:* decisões de 19/11; recuo e linha em branco alterados em 02/12 (opção A).

**RN-11. Quebra de página manual.**
- O botão "Quebra Pág." insere um marcador. No editor e na prévia, ele aparece como uma linha tracejada.
- No PDF, o texto seguinte começa numa página nova, e a linha não aparece.
- O marcador não pode ser escondido pela regra que oculta parágrafos vazios (RN-10).

*Origem:* 18/11; correção de 30/11 (PDF-08).

## 3. Imagens

**RN-12. Imagem no texto vira arquivo.**
- Toda imagem colada, arrastada ou já presente num texto é gravada no servidor como arquivo. O texto guarda só o endereço dela.
- Formatos aceitos: PNG, JPG, GIF, WEBP e BMP.
- O servidor confere se o arquivo é mesmo uma imagem.
- Duas imagens iguais viram um arquivo só.

*Origem:* decisão de 19/11. *No sistema:* `POST /api/imagens`, que grava em `uploads/imagens/`.

**RN-13. Redução de imagens largas.** Imagem com mais de 1600 pontos de largura é reduzida antes do envio, em no máximo 30%. Exemplo: 2400 → 1680. Imagens menores não mudam.
*Origem:* decisão de 19/11.

**RN-14. Imagens antigas.**
- Na primeira subida da versão, as imagens já gravadas dentro dos textos são convertidas em arquivo, e nenhuma é apagada.
- Imagem que não puder ser convertida (formato não aceito ou conteúdo inválido) continua no texto como estava, e a quantidade fica registrada no log.
- A conversão roda uma vez e fica registrada em `sisaudin_migracao`.

*Origem:* decisão de 19/11. *No sistema:* `ImagensDocumentoMigration`.

## 4. Papéis de trabalho e anexos

**RN-15. Papéis de trabalho.**
- Os arquivos enviados nos campos de texto (introdução, constatação, recomendação etc.) são papéis de trabalho e não saem no documento.
- O preliminar e o final do mesmo item compartilham os papéis de trabalho.
- **Limitação conhecida:** a ligação é pela posição da seção. Excluir ou reordenar uma constatação faz os arquivos da seguinte passarem para ela. A correção (ligação por id) é a do plano `PLANO-ANEXOS-POR-ID.md`, fora desta versão.

*Origem:* decisões de 19/11 e 24/11.

**RN-16. Anexos adicionais no documento.**
- Os anexos adicionais (do fim do documento) saem no documento.
- **Anexo do tipo arquivo:**
  - imagens aparecem inteiras;
  - PDF, Word, Excel e outros formatos aparecem só listados, com o nome do arquivo e a mensagem "Arquivo {FORMATO} anexado em separado ao documento";
  - as páginas de um PDF anexado não são juntadas ao documento.
- **Anexo do tipo texto:**
  - o título do anexo fica no cabeçalho ("ANEXO B – TÍTULO");
  - em seguida vem o texto;
  - abaixo do texto, os arquivos enviados pelo botão "Anexos" aparecem listados da mesma forma.

*Origem:* decisão de 19/11 (item 4) e D1 de 30/11.

**RN-17. Nome do documento nos anexos.** Os arquivos de um documento são procurados pelo mesmo nome usado ao gravá-los. No Parecer, os arquivos são gravados como "Parecer" e procurados como "Parecer" e "Parecer de Auditoria", para recuperar os que ficaram com o nome antigo. Na Nota Técnica, o nome é "Nota Técnica", com acento.
*Origem:* correção de 30/11.

## 5. Relatórios e Notas de Auditoria

**RN-18. Rótulos e numeração no formulário.**
- Os itens são mostrados como "Informação 01", "Constatação 01" e "Recomendação 01". A numeração das recomendações recomeça em cada constatação.
- Nas versões finais, o documento mostra "RECOMENDAÇÃO 01".
- Os rótulos são só de apresentação: as chaves internas dos papéis de trabalho ("4.1 - Constatação", "Recomendação 4.1.1") não mudam.

*Origem:* decisões de 19/11.

**RN-19. Arrasto entre informação e constatação.**
- O item arrastado vira um item novo do próprio documento, com o mesmo título e texto, e sai da lista de origem.
- Nenhum outro documento é alterado.
- O servidor só atualiza um item que já pertence àquela lista do documento. Um identificador de fora é tratado como item novo, mesmo em chamadas feitas sem a tela.

*Origem:* correção de 24/11. *No sistema:* `MesclaItensDocumento`.

**RN-20. Constatação com recomendações para as informações.** Antes de mover, o sistema avisa: "Esta constatação tem N recomendação(ões). Ao virar informação, elas serão excluídas. Continuar?". Cancelar não muda nada; confirmar exclui as recomendações.
*Origem:* 24/11.

**RN-21. Ordem gravada.**
- A ordem das informações, constatações e recomendações é a posição em que estão na tela no momento de salvar.
- A ordem vale para o RAI-P, RAI-F, NA-P e NA-F.
- Itens antigos sem ordem gravada aparecem na ordem de criação até o primeiro salvamento do documento.

*Origem:* 24/11.

**RN-22. Recomendação movida entre constatações.**
- Uma recomendação levada para outra constatação do mesmo documento continua sendo a mesma recomendação, com texto, data limite, risco, gerência, benefício e, nas versões finais, os reportes.
- Ela fica na posição em que foi solta.
- Isso vale mesmo que a constatação de origem seja excluída no mesmo salvamento.

*Origem:* 24/11.

## 6. Nota de Auditoria Final

**RN-23. Origem da NA-F.**
- A NA-F é criada a partir da NA-P do mesmo item. Ela herda o número e o ano, a introdução, os textos iniciais, as informações, as constatações e as recomendações (na mesma ordem), os anexos de texto e as gerências.
- Sem NA-P no item (criação com justificativa), a NA-F nasce vazia, com o próximo número da sequência das notas.
- A NA-F nunca é copiada do RAI-P.
- Pedir a criação de novo devolve a NA-F que já existe, sem criar outra.

*Origem:* correção de 24/11.

**RN-24. NA-F já criadas com o defeito.** As NA-F criadas antes desta versão não são corrigidas automaticamente. A área decide caso a caso, a partir de `verificar-nota-final.sql`: excluir e criar de novo, ou só acertar o número.
*Origem:* 24/11.

## 7. Prévia em janela separada

**RN-25. Janela da prévia.**
- A janela mostra a prévia ao vivo: acompanha a digitação sem precisar salvar.
- Enquanto a janela está aberta, o formulário ocupa a tela toda. Ao fechar a janela, a prévia volta ao formulário, no modo Lado a Lado.
- "Prévia paginada" mostra o PDF do servidor na janela. Ele não acompanha a digitação; "Voltar à prévia ao vivo" retorna.
- Se o navegador bloquear a janela, o sistema avisa. É preciso permitir pop-ups para o endereço do Sisaudin.

*Origem:* 18/11 (piloto no RAI-P), 25/11 (demais telas) e 30/11 (Reunião e Visita).

## 8. Reunião e Visita Técnica

**RN-26. Criação e numeração.**
- Reunião e Visita Técnica são criadas pelo menu "Criar Documento" de um item de trabalho. O item fica fixo e não muda depois.
- Um item pode ter várias reuniões e várias visitas.
- O número é dado pelo sistema na criação: há uma sequência por ano para as reuniões e outra para as visitas. O próximo número é o maior do ano mais 1. O ano é o da criação.
- Número, ano e item não mudam ao salvar. O registro nasce com a situação "Minuta" e a data de criação.
- Essa numeração é independente da dos relatórios e das notas.

*Origem:* D2 de 30/11. *No sistema:* `ReuniaoService`, `VisitaService`.

**RN-27. Conteúdo e anexos.**
- A Reunião tem data, tipo da reunião, título e o texto do registro.
- A Visita Técnica tem data, local, título e o texto do registro.
- O documento mostra três seções: I. DADOS GERAIS (item, número, data, tipo ou local), II. EQUIPE DE AUDITORIA (do item) e III. REGISTRO.
- Os arquivos do texto são papéis de trabalho, ligados ao próprio registro (seção "Reunião {id} - Texto" ou "Visita {id} - Texto"). Por isso não mudam de lugar se outro registro for excluído.
- O registro é salvo automaticamente e pode ser excluído pela lista de documentos do item.

*Origem:* 30/11.

## 9. Planejamento

**RN-28. Ordem das questões de auditoria.**
- A ordem das questões é mudada pelas setas ↑ e ↓, não por arrasto.
- O "Questão nº" acompanha a posição.
- Os anexos e os fatos da Matriz de Achados ficam com a mesma questão, porque são ligados ao identificador dela, não à posição.

*Origem:* versão 2026.11.1.0.2 (commit `0d697c9`), reaplicada nesta versão.

## 10. Implantação e dados

**RN-29. Mudanças no banco.**
- A subida cria a coluna `relatorio_recomendacao.ordem`, e `nota_preliminar_recomendacao.ordem` se faltar.
- Passa três colunas de texto da SAI e da CA a LONGTEXT.
- Converte as imagens (RN-14).
- Se faltarem as tabelas `reuniao` e `visita`, elas são criadas.
- Nada é apagado. Antes da subida, são obrigatórios o backup do banco e da pasta `uploads`.

*Origem:* checklist da 2026.11.2.

**RN-30. Volta à versão anterior.** Depois que a conversão das imagens rodou, voltar exige restaurar o backup do banco, porque a versão anterior não mostra as imagens convertidas. Perde-se o que foi gravado depois da subida.
*Origem:* checklist da 2026.11.2, seção 10.
