# Espaçamento, ABNT, anexos, numeração e imagens dos documentos

Data: 19/11/2026 (decisões) e 23/11/2026 (aplicação). Situação: **aplicado no repositório de teste**, ainda não homologado. Vai junto com a entrega de 18/11 (`docs/alteracoes-2026-11-18/PLANO-PDF-DOCUMENTOS.md`), na versão proposta 2026.11.2; não vai sozinho para produção.

## Pedido (resumo)

1. Conferir se os anexos são carregados nos documentos, na prévia e no PDF.
2. a 4. e 7. Espaçamento entre linhas simples e entre parágrafos 1,5, iguais no editor, na prévia e no PDF.
5. Padrões da ABNT para os relatórios (guia `regras-espacamento-abnt-relatorios.md`, NBR 10719).
6. Avaliar a paginação na prévia igual à do PDF.
8. e 9. Formulário: constatações e recomendações sem o número da seção (Constatação 01, Recomendação 01, reiniciando por constatação).
10. Recomendação: o texto acima dos campos Data Limite, Risco, Gerência e Benefício.
11. Imagens nos campos de texto: o base64 estourava o tamanho dos campos e impedia o salvamento.

## Decisões da área (19/11/2026)

1. **Espaçamento:** linhas simples; 1,5 linha entre parágrafos, com 0 antes e depois (substitui a ABNT).
2. **ABNT:** manter as decisões de 18/11 e adotar da ABNT o que não conflita.
3. **Anexos de seção** (introdução, constatação, recomendação etc.) são papéis de trabalho: nos campos, o botão passa de "Anexos" para "+ Papel de trabalho". Os anexos adicionais do fim do documento (e os do plano de ação) continuam "Anexos".
4. **Anexo em PDF:** não juntar as páginas ao PDF final. Word e Excel: não exigir conversão, só listar.
5. **Versões finais:** "REC 4.1.1" passa a "RECOMENDAÇÃO 01"; as Informações Preliminares seguem a mesma regra ("Informação 01").
6. **Imagens:** reduzir no máximo 30%. As imagens já gravadas não podem se perder: converter para arquivo.

## O que foi aplicado

**Espaçamento e ABNT** (`frontend/src/styles/documento.css` e o `<style>` do `RichTextEditor.jsx`, com os mesmos valores):
- Entre linhas: simples (`line-height: normal`, como o "Simples" do Word). Entre parágrafos: 1,5 linha (`1.5em`), 0 antes e depois. Valores em variáveis CSS (`--doc-entrelinhas`, `--doc-entre-paragrafos`, `--doc-recuo`).
- ABNT adotada: texto justificado e recuo de 1,25 cm na primeira linha em todos os documentos; citação longa (botão de citação do editor) com recuo de 4 cm, letra 10, espaço simples, sem itálico nem quadro; nota de rodapé em 10; numeração progressiva sem ponto ("1 INTRODUÇÃO", "2.1 OBJETIVO DA AUDITORIA") nos títulos e no sumário; margens laterais de 3 cm (esquerda) e 2 cm (direita).
- Mantido de 18/11 (conflita com a ABNT): fonte Calibri, título de figura/tabela 12 e "Fonte:" 8, número da página no rodapé à direita a partir do sumário, capa contada na numeração, topo de 30 mm e base de 26 mm (folha timbrada).
- No editor, Enter cria parágrafo `<p>`. Na prévia e no PDF, um parágrafo vazio (linha em branco usada antes para separar parágrafos) não aparece: o espaço já é automático.
- SAI, OS, CA e Planejamento: os textos com formatação ganharam a classe `texto-comum`, para seguir as mesmas regras.

**Numeração e ordem no formulário** (RAI-P, RAI-F, NA-P e NA-F):
- Rótulos "Informação 01", "Constatação 01" e "Recomendação 01" (reinicia por constatação), também na recomendação recolhida; nas versões finais, "RECOMENDAÇÃO 01" no lugar de "REC 4.1.1".
- O editor da recomendação fica acima dos campos.
- As **chaves dos anexos não mudaram** (continuam `4.1 - Constatação`, `Recomendação 4.1.1`…): ver "Pendência".

**Anexos:**
- `FileAttachmentManager.jsx`: rótulo "+ Papel de trabalho" por padrão; "Anexos" nos anexos adicionais (Anexo B, C…).
- Anexo adicional em PDF: deixou de ser mostrado num quadro (`<iframe>`, que saía em branco no PDF do servidor) e passou a ser listado ("Arquivo PDF anexado em separado ao documento"), sem página em paisagem. Word, Excel e outros: listados com o formato.
- Corrigido: na **Nota Técnica**, os arquivos dos anexos adicionais não apareciam na prévia nem no PDF (o formulário grava a chave "Anexo B" para o primeiro anexo e a prévia procurava "Anexo A").
- Conferido: imagens dos anexos adicionais aparecem na prévia e no PDF; papéis de trabalho não saem no documento (por decisão).

**Imagens** (backend + front):
- `POST /api/imagens` (`ImagemDocumentoController`, `ImagemDocumentoService`): grava em `uploads/imagens/{sha256}.{ext}` e devolve `/uploads/imagens/...` (endereço relativo). Aceita png, jpg, gif, webp e bmp; confere que é imagem.
- Editor: toda imagem em base64 (colada, arrastada ou vinda de texto antigo) é enviada e trocada pelo endereço; antes do envio, imagem com mais de 1600 px de largura é reduzida no máximo 30% (`src/utils/imagemDocumento.js`). Ex.: 2400 px → 1680 px.
- Conversão na subida (`ImagensDocumentoMigration`, registrada em `sisaudin_migracao`): 
  - `2026-11-colunas-texto-longtext`: `solicitacao.orientacoes_gerais`, `solicitacao.informacoes_solicitadas` e `comunicacao.orientacoes_gerais` passam de TEXT (64 KB) a LONGTEXT (as entidades também).
  - `2026-11-imagens-base64-para-arquivo`: toda `<img src="data:image/...">` gravada no banco vira arquivo e o texto passa a guardar o endereço. Nenhuma imagem é apagada. Banco local: 37 imagens em 17 registros, gravadas em 24 arquivos (repetidas viram um arquivo só); nenhuma ficou em base64.
- Segurança: nesta cópia o `/uploads/**` exige login e o `<img>` não manda token. Foi liberada **só a leitura** de `/uploads/imagens/**` (`SecurityConfig`); o resto de `/uploads` continua protegido.
- Desenvolvimento: o Vite repassa `/uploads` ao backend (`vite.config.js`). No nginx e no JAR unificado o endereço relativo já funciona.

**Paginação na prévia (item 6):**
- Janela separada do RAI-P: botão "Prévia paginada", que mostra o próprio PDF do servidor na janela (paginação exata; não acompanha a digitação) e "Voltar à prévia ao vivo".
- O Chromium do servidor fica aberto entre gerações (numa thread só, porque o Playwright não aceita várias). O RAI de 108 páginas saiu em cerca de 55 s pelo teste automatizado.
- Paged.js (paginação ao vivo) não foi feito: pesado em relatórios grandes e não idêntico ao servidor.

## Pendência: ligação dos anexos pela posição

**24/11:** a área escolheu a opção A. Plano em `docs/alteracoes-2026-11-24/PLANO-ANEXOS-POR-ID.md`.

Os anexos de seção são ligados pela posição (`4.1 - Constatação`, `Recomendação 4.1.1`, `Anexo B`). Ao excluir ou reordenar uma constatação, os arquivos da seguinte passam para ela.

A troca para chave por id (como no Planejamento) **não foi feita**, porque o preliminar e o final do mesmo item **compartilham** os anexos (mesmo item e mesmo documento, "Relatório de Auditoria" ou "Nota de Auditoria") e a constatação do final não guarda de qual constatação do preliminar veio. Opções para a área:

- **A.** Gravar no final a origem de cada constatação, recomendação e informação (coluna nova, preenchida ao criar o final e, para os já existentes, pela ordem) e usar a chave pelo id do preliminar nos dois documentos. Mantém o compartilhamento.
- **B.** Separar os anexos do preliminar e do final (documento "Relatório de Auditoria - Final"), copiando os do preliminar ao criar o final. Cada documento passa a ter os seus.
- **C.** Manter como está e só impedir reordenar/excluir constatação que tenha papéis de trabalho (aviso, como no Planejamento).

## Testes feitos (banco local; backup em `sisaudin_novo_v10` antes da conversão)

- Backend e front locais com navegador automatizado: PDF pelas 10 telas (RAI-P 8 e 9, RAI-F 11, NA-P 7, NA-F 8, NT 5, Parecer 2, OS 5, CA 6, Planejamento 7, SAI 36) e pela janela separada.
- RAI-P 8: imagens convertidas aparecem no PDF (13 páginas com imagem), com "Fonte: … | Acesso em" em 8.
- Editor: imagem de 2400 px colada virou `/uploads/imagens/...` com 1680 px; espaço entre parágrafos de 1,5 linha e recuo de 1,25 cm no editor; a imagem de teste foi removida em seguida.
- Formulário: rótulos "Constatação 01"/"Recomendação 01", "+ Papel de trabalho" e editor da recomendação acima dos campos.
- O salvamento automático do RAI-P gravou de volta os mesmos dados ao abrir a tela (comportamento que já existia).

## Implantação (acrescentar ao roteiro da 2026.11.2)

- Backup do banco **e da pasta `uploads`** antes da primeira subida: a conversão grava arquivos em `uploads/imagens` e reescreve os textos.
- Na subida, conferir no log `[ImagensDocumentoMigration]` as duas etapas e a tabela `sisaudin_migracao`.
- nginx: `/uploads/` já é repassado ao backend; nada a mudar.
- Testes PDF-11 a PDF-18 do `TESTES-SISTEMA.html`.
