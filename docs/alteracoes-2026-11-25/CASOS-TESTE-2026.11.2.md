# Casos de teste — Sisaudin 2026.11.2

| | |
|---|---|
| Versão do sistema | 2026.11.2 |
| Documentos relacionados | `REQUISITOS-2026.11.2.md`, `REGRAS-NEGOCIO-2026.11.2.md`, `CHECKLIST-2026.11.2.html` |
| Onde marcar o resultado | `docs/alteracoes-2026-10-27/TESTES-SISTEMA.html` (todos os casos desta lista estão lá; os CMP no grupo 13) |

## Como usar

- **Ambiente:** **H** = só na homologação, porque cria ou altera dados. **HP** = homologação e produção, porque só consulta ou gera PDF.
- **Obrigatório (Obr.):** sem aprovação, a versão não vai para produção.
- Os códigos são os mesmos do `TESTES-SISTEMA.html`. Os casos **CMP** (grupo 13, "Complementos da versão 2026.11.2") cobrem as correções de 25/11, o desempenho do PDF e as conferências da implantação.
- Antes de começar: Ctrl+F5, aba Rede aberta (F12) e pop-ups permitidos para o endereço do Sisaudin.
- Itens de referência do `TESTES-SISTEMA.html`:
  - `{PAINT}`: item PAINT com RAI-P;
  - `{EXTRA}`: item EXTRA;
  - `{NOTAS}`: item com Nota de Auditoria Preliminar.
- **Repetir obrigatoriamente na 2ª rodada** (falharam na 1ª e foram corrigidos em 30/11): PDF-08, PDF-11, PDF-16, PDF-18, EXC-05 e REG-01.
- **Repetir depois das correções de 02/12** (parágrafos, recuo e palavra longa no Planejamento): PDF-05, PDF-11, PDF-12 e PDF-19.

## Resumo

| Suíte | Casos | Requisitos |
|---|---|---|
| A. PDF e folha timbrada | PDF-01 a PDF-06, PDF-09, CMP-01 a CMP-05 | RF-01 a RF-12, RNF-01 a RNF-03 |
| B. Espaçamento e editor | PDF-07, PDF-08, PDF-11, PDF-12 | RF-13 a RF-18 |
| C. Imagens | PDF-17, PDF-18, CMP-09 | RF-19, RF-20 |
| D. Papéis de trabalho e anexos | PDF-14, PDF-15, PDF-16 | RF-21 a RF-24 |
| E. Formulário, arrasto e ordem | PDF-13, ARR-01 a ARR-04 | RF-25 a RF-30 |
| F. Nota de Auditoria Final | ROT-02 | RF-31 |
| G. Janela da prévia | PDF-10, CMP-06, CMP-07 | RF-32 a RF-34 |
| H. Reunião e Visita Técnica | REG-01, EXC-05 | RF-35 a RF-37 |
| I. Planejamento | PLA-15, PDF-19 | RF-38, RF-39, RF-09 |
| J. Outros | CMP-08, CMP-10 | RF-40, RF-41 |
| K. Regressão | SAV, EXC-01 a EXC-04, PLA-01 | — |

---

## A. PDF e folha timbrada

### PDF-01 — SAI: letra e números das questões
- **Amb.:** HP. **Obr.:** sim. **Req./Regras:** RF-01, RF-02, RF-05; RN-02, RN-07, RN-09.
- **Passos:** abrir uma SAI com várias questões numeradas e clicar em "Gerar PDF no Servidor".
- **Esperado:**
  - texto no mesmo tamanho da tela, não maior;
  - números das questões inteiros, dentro da margem;
  - logotipo no alto e faixa www.ghc.com.br no pé de todas as páginas;
  - "Página X de Y" à direita e nada à esquerda;
  - nenhum título de seção (I., II., …) sozinho no fim de uma página.

### PDF-02 — RAI-P/REAI-P: rodapé, capa e sumário
- **Amb.:** HP. **Obr.:** sim. **Req./Regras:** RF-02 a RF-04; RN-02 a RN-04, RN-06.
- **Passos:**
  1. Gerar o PDF de um RAI-P ou REAI-P com várias constatações.
  2. Comparar o sumário com as páginas do PDF.
- **Esperado:**
  - capa sem folha timbrada e sem rodapé;
  - nota introdutória com a folha timbrada e "Versão Preliminar", sem número de página;
  - a partir do sumário, "Versão Preliminar" à esquerda e "Página X de Y" à direita, com Y contando a capa e a nota;
  - cada número do sumário é a página do título, inclusive "2.5 CRITÉRIOS LEGAIS E DE REFERÊNCIA", sem ponto depois do número.

### PDF-03 — Nota de Auditoria Preliminar
- **Amb.:** HP. **Obr.:** sim. **Req./Regras:** RF-03, RF-12; RN-04.
- **Passos:** gerar o PDF de uma NA-P.
- **Esperado:**
  - rodapé igual ao do PDF-02;
  - o arquivo tem o nome da nota (ex.: "NA 05_2025.pdf"), e não "Relatorio_Preliminar_…".

### PDF-04 — Versões finais sem "Versão Preliminar"
- **Amb.:** HP. **Obr.:** sim. **Req./Regras:** RF-03; RN-04, RN-05.
- **Passos:** gerar o PDF de um RAI-F e de uma NA-F.
- **Esperado:**
  - rodapé só com "Página X de Y" e a faixa;
  - nenhuma página em branco depois da nota introdutória;
  - a moldura da nota introdutória ocupa a página.

### PDF-05 — Demais documentos
- **Amb.:** HP. **Obr.:** sim. **Req./Regras:** RF-01, RF-02, RF-05; RN-02, RN-07.
- **Passos:** gerar o PDF de uma OS, uma CA, um Planejamento, um Parecer e uma Nota Técnica.
- **Esperado:**
  - todos na folha timbrada, com "Página X de Y" e sem "Versão Preliminar";
  - texto em 12 e títulos em 14;
  - o espaçamento dos parágrafos da CA e do Planejamento é o mesmo na tela e no PDF (02/12).

### PDF-06 — Nota de rodapé
- **Amb.:** HP. **Obr.:** não. **Req./Regras:** RF-08; RN-08.
- **Passos:** gerar o PDF de um documento com nota de rodapé (botão do livro no editor).
- **Esperado:**
  - a nota aparece no pé da página da chamada [1], acima do rodapé da folha timbrada, sem cobri-lo;
  - o sumário continua com os números certos.

### PDF-09 — Sumário na tela
- **Amb.:** HP. **Obr.:** não. **Req./Regras:** RF-04; RN-06.
- **Passos:** abrir um RAI-P e ver o sumário na prévia.
- **Esperado:** os números do sumário aparecem como "–".

### CMP-01 — Palavras longas dentro da margem
- **Amb.:** H. **Obr.:** sim. **Req.:** RF-09.
- **Passos:**
  1. Num RAI-P, digitar num texto um endereço longo sem espaços (ex.: `https://www.exemplo.gov.br/pasta/subpasta/arquivo-com-nome-muito-longo-sem-espacos.pdf`).
  2. Digitar o mesmo endereço num campo do Anexo A (Plano de Ação).
  3. Ver a prévia e gerar o PDF.
- **Esperado:**
  - o endereço é quebrado no fim da linha, dentro da margem direita, na prévia e no PDF;
  - os quadros do Anexo A não saem da página.

### CMP-02 — Capa do RAI-F igual à do RAI-P
- **Amb.:** HP. **Obr.:** não. **Req.:** RF-10.
- **Passos:** gerar o PDF de um RAI-P e do RAI-F do mesmo item e comparar as capas.
- **Esperado:**
  - mesmas margens, com o logotipo inteiro e centralizado;
  - título em duas linhas;
  - número e "Gerência de Auditoria Interna" no mesmo tamanho;
  - muda só "Versão Final".

### CMP-03 — Margens da Comunicação de Auditoria
- **Amb.:** HP. **Obr.:** não. **Req./Regras:** RF-06, RF-10; RN-08.
- **Passos:** gerar o PDF de uma CA e de uma OS e comparar as margens.
- **Esperado:** as mesmas margens nas duas (cerca de 1,5 cm dos lados). Antes, a CA tinha cerca de 4,5 cm à esquerda.

### CMP-04 — PDF de relatório grande
- **Amb.:** H. **Obr.:** sim. **Req.:** RNF-01, RNF-03.
- **Passos:** gerar o PDF do maior RAI ou REAI do banco (100 páginas ou mais).
- **Esperado:**
  - o PDF sai sem erro de tempo esgotado e sem erro 413;
  - na aba Rede, `POST /api/pdf/…` responde 200;
  - referência local: 108 páginas em cerca de 55 s.

### CMP-05 — Dois PDFs ao mesmo tempo
- **Amb.:** H. **Obr.:** não. **Req.:** RNF-02.
- **Passos:** em duas abas, clicar em "Gerar PDF no Servidor" quase juntos, em dois documentos.
- **Esperado:** os dois PDFs são baixados; um espera o outro, sem erro.

---

## B. Espaçamento e editor

### PDF-07 — Título e fonte de tabela
- **Amb.:** H. **Obr.:** não. **Req./Regras:** RF-16; RN-07.
- **Passos:**
  1. Num texto, inserir uma tabela, pôr o cursor nela e clicar em "Título/Fonte Tab.".
  2. Preencher título e fonte, confirmar e gerar o PDF.
  3. Abrir de novo, deixar os dois em branco e confirmar.
- **Esperado:**
  - no PDF, título centralizado em negrito (12) acima da tabela, texto da tabela em 10 e "Fonte: …" (8) abaixo;
  - no passo 3, título e fonte somem e a tabela fica.

### PDF-08 — Quebra de página manual
- **Amb.:** H. **Obr.:** sim (repetir). **Req./Regras:** RF-17; RN-11.
- **Passos:**
  1. Num texto de um RAI-P, clicar em "Quebra Pág." no meio do texto e gerar o PDF.
  2. Repetir num RAI-F e numa OS.
- **Esperado:**
  - no editor e na prévia, aparece uma linha tracejada;
  - no PDF, o texto depois da linha começa numa página nova, e a linha não aparece.

### PDF-11 — Espaçamento e ABNT
- **Amb.:** HP. **Obr.:** sim (repetir). **Req./Regras:** RF-06, RF-13 a RF-15; RN-08, RN-10.
- **Passos:** abrir um RAI-P com vários parágrafos e uma citação longa e comparar o editor, a prévia e o PDF.
- **Esperado:**
  - espaço simples entre linhas e 1,5 linha entre parágrafos, nos três;
  - texto justificado e sem recuo na primeira linha, a não ser onde o recuo foi ligado pelo botão (02/12);
  - linha em branco digitada aparece igual nos três (02/12);
  - citação recuada 4 cm, em letra menor, sem itálico nem quadro;
  - títulos sem ponto ("1 INTRODUÇÃO"), também no sumário;
  - no PDF, margens laterais de 1,5 cm dos dois lados.

### PDF-12 — Novo parágrafo e recuo no editor
- **Amb.:** H. **Obr.:** sim (repetir após 02/12). **Req./Regras:** RF-14, RF-18; RN-10.
- **Passos:**
  1. num campo vazio, escrever uma frase, apertar Enter e escrever outra;
  2. escrever um texto longo de uma vez e depois apertar Enter no meio dele em dois ou três pontos;
  3. com o cursor no segundo parágrafo, clicar no botão de recuo; selecionar dois parágrafos e clicar de novo;
  4. comparar editor e prévia, gerar o PDF e recarregar a página.
- **Esperado:**
  - a segunda frase começa com o espaço de parágrafo, sem recuo e sem linha em branco;
  - todos os parágrafos, inclusive o primeiro, com o mesmo espaço no editor, na prévia e no PDF;
  - recuo de 1,25 cm só nos parágrafos escolhidos; clicar de novo tira;
  - depois de recarregar, o editor continua igual à prévia.

---

## C. Imagens

### PDF-17 — Imagem colada no texto
- **Amb.:** H. **Obr.:** sim. **Req./Regras:** RF-19; RN-12, RN-13.
- **Passos:**
  1. Colar (Ctrl+V) uma captura de tela grande num texto.
  2. Esperar "Salvo às hh:mm" e recarregar.
  3. Gerar o PDF.
- **Esperado:**
  - o documento salva sem erro, e a imagem continua no texto depois de recarregar;
  - a imagem aparece no PDF;
  - na aba Rede, a imagem vem de `/uploads/imagens/…`.

### PDF-18 — Imagens antigas convertidas
- **Amb.:** HP. **Obr.:** sim (repetir). **Req./Regras:** RF-20; RN-14.
- **Passos:** abrir um documento antigo que tinha imagem no texto e gerar o PDF.
- **Esperado:** a imagem aparece no formulário, na prévia e no PDF, como antes.
- **Observação:** na 1ª rodada, a falha registrada foi a dos anexos (PDF-16). Confirmar também as imagens.

### CMP-09 — Conversão das imagens na subida
- **Amb.:** HP (feito pela TI). **Obr.:** sim. **Req./Regras:** RF-20, RNF-06; RN-14, RN-29.
- **Passos:** seções 1, 5 e 6 do `CHECKLIST-2026.11.2.html`.
- **Esperado:**
  - o log tem as 2 linhas `[ImagensDocumentoMigration]`, com o mesmo número de registros contado antes;
  - a consulta de base64 dá 0, ou as restantes estão anotadas;
  - `sisaudin_migracao` tem as 2 etapas;
  - as contagens de linhas são iguais às de antes.

---

## D. Papéis de trabalho e anexos

### PDF-14 — Papéis de trabalho e anexos
- **Amb.:** HP. **Obr.:** sim. **Req./Regras:** RF-21; RN-15.
- **Passos:** em qualquer documento, ver o botão abaixo dos campos de texto e o dos anexos adicionais.
- **Esperado:**
  - nos campos, "+ Papel de trabalho (N)", com os mesmos arquivos de antes;
  - nos anexos adicionais, "Anexos (N)";
  - os papéis de trabalho não aparecem na prévia nem no PDF.

### PDF-15 — Anexo adicional em PDF, Word ou Excel
- **Amb.:** H. **Obr.:** não. **Req./Regras:** RF-22; RN-16.
- **Passos:** num anexo adicional do tipo arquivo, enviar um PDF, um Word e uma imagem e gerar o PDF do documento.
- **Esperado:**
  - PDF e Word aparecem só listados (nome e formato), sem as páginas do arquivo e sem página em paisagem;
  - a imagem aparece inteira.

### PDF-16 — Arquivos dos anexos adicionais
- **Amb.:** H. **Obr.:** sim (repetir). **Req./Regras:** RF-23, RF-24; RN-16, RN-17.
- **Passos:**
  1. Numa Nota Técnica, criar um anexo adicional do tipo "Conteúdo Digitado (Texto)", escrever um texto e enviar pelo botão "Anexos" um PDF (ex.: uma ordem de serviço) e um Word.
  2. Criar outro anexo do tipo Arquivo e enviar um PDF.
  3. Recarregar a página e gerar o PDF.
  4. Repetir num Parecer e num RAI-P.
- **Esperado:**
  - no anexo de texto: o título no cabeçalho, o texto e, abaixo, os arquivos listados pelo nome e formato;
  - no anexo de arquivo: os arquivos listados da mesma forma;
  - depois de recarregar, os arquivos continuam no formulário, na prévia e no PDF, inclusive no Parecer.

---

## E. Formulário, arrasto e ordem

### PDF-13 — Rótulos do formulário
- **Amb.:** HP. **Obr.:** não. **Req./Regras:** RF-25, RF-26; RN-18.
- **Passos:** abrir um RAI-P, um RAI-F, uma NA-P e uma NA-F com constatações e recomendações.
- **Esperado:**
  - "Informação 01", "Constatação 01" e "Recomendação 01", com as recomendações recomeçando em 01 em cada constatação;
  - na recomendação, o texto vem antes dos campos;
  - nas finais, o documento mostra "RECOMENDAÇÃO 01".

### ARR-01 — Informação para constatações
- **Amb.:** H. **Obr.:** sim. **Req./Regras:** RF-27; RN-19.
- **Passos:**
  1. Abrir o RAI-P de outro item e anotar quantas constatações ele tem.
  2. No RAI-P de `{PAINT}`, arrastar a "Informação 01" para o fim das constatações, esperar salvar e recarregar.
  3. Abrir de novo o RAI-P do outro item.
- **Esperado:**
  - a informação virou a última constatação, com o mesmo título e texto, e saiu das informações;
  - o RAI-P do outro item ficou igual.

### ARR-02 — Constatação com recomendações para informações
- **Amb.:** H. **Obr.:** sim. **Req./Regras:** RF-28; RN-20.
- **Passos:**
  1. Arrastar para as informações uma constatação com recomendações e clicar em Cancelar.
  2. Repetir e clicar em OK, esperar salvar e recarregar.
- **Esperado:**
  - aparece o aviso "Esta constatação tem N recomendação(ões)…";
  - ao cancelar, nada muda;
  - ao confirmar, ela vira informação sem as recomendações, e continua assim depois de recarregar.

### ARR-03 — Ordem das informações e constatações
- **Amb.:** H. **Obr.:** sim. **Req./Regras:** RF-29; RN-21.
- **Passos:** no RAI-P de `{PAINT}` e na NA-P de `{NOTAS}`, levar a última constatação e a última informação para o começo, esperar salvar e recarregar.
- **Esperado:** as listas continuam na ordem nova.

### ARR-04 — Recomendação para outra constatação
- **Amb.:** H. **Obr.:** sim. **Req./Regras:** RF-29, RF-30; RN-21, RN-22.
- **Passos:**
  1. No RAI-P, arrastar a primeira recomendação da Constatação 01 para o fim da Constatação 02 e trocar duas recomendações da 02 de lugar.
  2. Esperar salvar e recarregar.
  3. Repetir num RAI-F ou numa NA-F, com uma recomendação que tenha reportes.
- **Esperado:**
  - a recomendação fica no fim da 02, com todos os dados, e sai da 01;
  - a ordem trocada continua depois de recarregar;
  - no documento final, os reportes vão junto.

---

## F. Nota de Auditoria Final

### ROT-02 — Criar Nota de Auditoria Final
- **Amb.:** H. **Obr.:** sim. **Req./Regras:** RF-31; RN-23.
- **Passos:**
  1. No item `{NOTAS}`, escolher "Criar Documento → Nota de Auditoria Final" (preencher a justificativa, se pedir).
  2. Recarregar.
- **Esperado:**
  - a NA-F abre e continua aberta depois de recarregar;
  - ela tem o número e o ano da NA-P e a introdução, as informações, as constatações e as recomendações dela, na mesma ordem.
- **Variação:** num item sem NA-P, a NA-F nasce vazia, com número próprio, e nunca copia o RAI-P.

---

## G. Janela da prévia

### PDF-10 — RAI-P: prévia em janela separada
- **Amb.:** HP. **Obr.:** sim. **Req./Regras:** RF-32, RF-33; RN-25.
- **Passos:**
  1. Num RAI-P, clicar em "Janela".
  2. Digitar um texto no formulário.
  3. Na janela, clicar em "Prévia paginada", "Voltar à prévia ao vivo", "Gerar PDF no Servidor" e "Fechar".
- **Esperado:**
  - abre a janela, e o formulário mostra "A prévia está aberta em outra janela";
  - o texto aparece na janela na hora;
  - a prévia paginada mostra as páginas do PDF;
  - o PDF sai igual ao da tela;
  - ao fechar, a prévia volta ao formulário (Lado a Lado).

### CMP-06 — Janela nas demais telas
- **Amb.:** HP. **Obr.:** sim. **Req./Regras:** RF-32; RN-25.
- **Passos:** abrir a janela, digitar e fechar em: RAI-F, NA-P, NA-F, Nota Técnica, Parecer, OS, CA, SAI, Planejamento, Reunião e Visita.
- **Esperado:** em todas, a janela acompanha a digitação, gera o PDF e devolve a prévia ao fechar.

### CMP-07 — Lado a Lado e barra do alto
- **Amb.:** HP. **Obr.:** não. **Req.:** RF-34.
- **Passos:**
  1. Num RAI-P, no modo "Lado a Lado", com a janela do navegador em cerca de 1366 px de largura, ver a prévia.
  2. Ver a barra do alto.
- **Esperado:**
  - a folha começa na margem do painel, sem cortar o logotipo nem o começo das linhas;
  - a barra passa para duas linhas, e o botão "Janela" fica visível.

---

## H. Reunião e Visita Técnica

### REG-01 — Reunião e Visita Técnica
- **Amb.:** H. **Obr.:** sim (repetir). **Req./Regras:** RF-35 a RF-37; RN-26, RN-27.
- **Passos:**
  1. No item `{PAINT}`, escolher "Criar Documento > Reunião". Preencher data, tipo, título e o registro, e enviar um papel de trabalho.
  2. Esperar "Salvo às hh:mm", recarregar e gerar o PDF.
  3. Criar uma segunda Reunião no mesmo item e uma Visita Técnica (com o local).
  4. Abrir a lista de documentos do item.
- **Esperado:**
  - abre "Registro de Reunião nº NN/AAAA", com o item travado e Editor, Lado a Lado, Preview e Janela;
  - os dados continuam depois de recarregar;
  - o PDF sai na folha timbrada com dados gerais, equipe e registro;
  - a segunda reunião recebe o número seguinte do ano, e a visita tem numeração própria;
  - na lista aparecem "Reunião" e "Visita Técnica", que abrem a tela certa.

### EXC-05 — Excluir Reunião e Visita Técnica
- **Amb.:** H. **Obr.:** sim (repetir). **Req./Regras:** RF-37; RN-26.
- **Passos:**
  1. Nos itens `{PAINT}` e `{EXTRA}`, criar uma Reunião e uma Visita Técnica pelo "Criar Documento".
  2. Excluir as duas pela lista de documentos.
- **Esperado:** criadas e excluídas sem mensagem de erro, nos dois tipos de item.

---

## I. Planejamento

### PLA-15 — Reordenar questões com ↑ e ↓
- **Amb.:** H. **Obr.:** sim. **Req./Regras:** RF-38, RF-39; RN-28.
- **Passos:**
  1. Num Planejamento com três ou mais questões, sendo uma com anexo e com fato na Matriz de Achados, mover a última para o começo pelas setas ↑.
  2. Abrir uma lista de seleção (gerências) de uma questão e clicar na barra de rolagem da página.
  3. Criar uma questão nova, digitar o texto e, logo em seguida, movê-la com ↓.
  4. Esperar salvar e recarregar.
- **Esperado:**
  - a ordem nova continua depois de recarregar, no formulário e no documento, e o "Questão nº" acompanha a posição;
  - os anexos e os fatos da Matriz continuam com a mesma questão;
  - no passo 2, a questão não fica presa com borda tracejada;
  - no passo 3, o texto fica na questão certa;
  - as questões não são arrastadas com o mouse.

### PDF-19 — Palavra longa na Amostra e em Trabalhos Anteriores
- **Amb.:** H. **Obr.:** sim. **Req./Regras:** RF-09, RF-13.
- **Passos:**
  1. Num Planejamento, escrever uma palavra muito longa, sem espaço, nos campos Critério, Universo, Amostra e Porcentagem de Representatividade (VII) e em Auditoria Interna, TCU e CGU (VI).
  2. Nesses campos, escrever também dois parágrafos.
  3. Ver a prévia e gerar o PDF.
- **Esperado:**
  - a palavra longa é quebrada no fim da linha e não passa da margem direita, na prévia e no PDF;
  - os parágrafos desses campos têm o mesmo espaçamento dos outros campos.
- **Observação:** falha encontrada em 02/12 na homologação.

---

## J. Outros

### CMP-08 — Ordem de Serviço sem item
- **Amb.:** HP. **Obr.:** não. **Req.:** RF-40.
- **Passos:** abrir uma OS que não tenha item de trabalho vinculado.
- **Esperado:** a tela abre normalmente, sem ficar em branco.

### CMP-10 — Página "Versões do Sisaudin"
- **Amb.:** HP. **Obr.:** sim. **Req.:** RF-41.
- **Passos:** menu Sisaudin > Versões do Sisaudin; clicar em "Solicitar Mudanças".
- **Esperado:**
  - a 2026.11.2 aparece no topo, como "Atual", com a data da implantação e os grupos de novidades;
  - "Solicitar Mudanças" abre o sistema de solicitações.

---

## K. Regressão

Rodar os grupos já existentes no `TESTES-SISTEMA.html`, porque as telas que eles cobrem foram alteradas:
- **SAV:** salvamento automático do RAI-P, RAI-F, notas e Parecer;
- **EXC-01 a EXC-04:** exclusão de documentos pela lista de itens;
- **PLA-01:** salvar um Planejamento logo depois de salvar um item.

## Registro da execução

| Rodada | Data | Commit | Responsável | Aprovados | Reprovados | Observações |
|---|---|---|---|---|---|---|
| 1ª homologação | | | | | PDF-08, PDF-16, PDF-18, EXC-05 | Corrigidos em 30/11 |
| 2ª homologação | | | | | | |
| Produção | | | | | | |
