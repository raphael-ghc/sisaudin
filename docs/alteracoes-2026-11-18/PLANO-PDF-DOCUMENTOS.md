# Plano: tela, impressão e PDF iguais nos documentos dos itens de trabalho

> Atualizado em 19/11/2026: margens laterais passaram a 30 mm (esquerda) e 20 mm (direita), padrão ABNT, e o espaçamento mudou. Ver `docs/alteracoes-2026-11-19/PLANO-ESPACAMENTO-ANEXOS-IMAGENS.md`.

Data: 18/11/2026. Situação: **aplicado no repositório de teste em 18/11/2026** (ver "O que foi aplicado", no fim). Ainda não foi para homologação nem produção; não vai sozinho para produção (decisão da área).

## Pedido

> Ao salvar ou gerar o PDF da SAI a fonte fica muito grande; reduzindo o tamanho nas opções avançadas, os números das questões são cortados. Na verdade isso está ocorrendo em todos os documentos: a tela de edição está diferente do modo impressão em PDF e do modo "Gerar PDF no servidor". Incluir paginação e quebra de página, ajustar as páginas no sumário, incluir rodapé nas versões preliminares (NA, RAI e REAI).

Este plano junta duas análises do código: a do Claude e a do Gemini (Antigravity). Ambas foram conferidas no código.

## Diagnóstico resumido

Cada documento tem três (às vezes quatro) modos de saída, e cada um usa um estilo diferente:

| Modo | Onde está | Estilo que usa |
|---|---|---|
| Tela de edição | `<style>` de cada tela + `frontend/src/index.css` + `RichTextEditor.jsx` | CSS compilado (Tailwind 4). Texto em 12pt (`index.css`) ou 14pt (editor e relatórios). |
| Impressão (Ctrl+P) | `@media print` de cada tela + `index.css` | O mesmo CSS, com margens diferentes por tela. Sem rodapé e sem número de página. |
| Gerar PDF no Servidor | HTML montado à mão em cada tela, enviado a `/api/pdf/gerar` ou `/api/pdf/gerar-sem-sumario` (`PdfGeneratorService`, Playwright) | Outra cópia de CSS por tela. SAI, OS, CA e Planejamento carregam o Tailwind 3 pelo CDN. O backend força **18pt** (com sumário) ou **12pt** (sem sumário) com `!important` em toda `div`, `span`, `td` etc. |
| Visualizar/Baixar PDF (html2pdf) | `DocumentPdfViewerModal.jsx`, `utils/pdfUtils.js` | Transforma a página em imagem; o texto não pode ser selecionado. |

Causas por sintoma:

- **Fonte grande:** regras de fonte com `!important` no `PdfGeneratorService` (linhas 31-35 e 304-308).
- **Números das questões cortados na SAI (hipótese a reproduzir):** a SAI não tem estilo de lista, o HTML do servidor usa `@page { margin: 15mm 0 }` (sem margem lateral), a impressão zera o espaçamento interno (`padding: 0 !important`) e o Tailwind do CDN zera listas. O número da lista fica fora da área impressa.
- **Sumário errado:**
  - na tela, o número é estimado por pixels fixos (`PRINTABLE_PORTRAIT_PX = 971`);
  - no servidor, a segunda geração usa margem inferior diferente da primeira quando há nota de rodapé (12mm × 30mm);
  - o título é procurado por texto. O item 2.5 diverge: "CRITÉRIOS LEGAIS DE REFERÊNCIA" no sumário e "CRITÉRIOS LEGAIS E DE REFERÊNCIA" no corpo.
- **Sem paginação/rodapé na impressão:** o código que numerava as páginas foi esvaziado. O CSS de `.page-footer` existe no RAI-P e na NA-P, mas nenhum elemento o usa.
- **Outros achados:**
  - o PDF da NA-P baixa com o nome `Relatorio_Preliminar_...`;
  - as notas de rodapé são desenhadas pelo PDFBox numa altura fixa e podem sobrepor o rodapé de página;
  - o backend usa **Playwright 1.41** (Chromium anterior ao 131), que não mostra rodapé feito por CSS (`@page` com margem). Por isso o rodapé do servidor continua pelo `footerTemplate` do Playwright.

---

## Fase 0: decisões e reprodução (antes de codificar)

**Decisões da área (18/11/2026):**

1. **Saída oficial:** o PDF do servidor.
2. **Rodapé das preliminares:** "Versão Preliminar" à esquerda e "Página X de Y" à direita. Sem logotipo no rodapé; o logotipo vai só no cabeçalho. O documento tem a aparência da folha timbrada do GHC: logotipo "GHC 100%SUS Grupo Hospitalar Conceição" no alto, à esquerda (`frontend/src/img/ghc_cabecalho.png`), e faixa "www.ghc.com.br" no pé (`frontend/src/img/ghc_rodape.png`).
3. **Tamanhos:** títulos 14pt; título de ilustrações e de tabelas 12pt; texto 12pt; fonte (linha "Fonte:") de imagens e de tabelas 8pt.
4. **Numeração:** a capa e a nota introdutória contam na numeração, mas não mostram o número.
5. **Fase 7:** modo B (prévia ao vivo em janela separada), com piloto no RAI-P.

As questões que ainda faltam estão em "Questões em aberto", no fim deste arquivo.

**Perguntas originais para a área (respondidas acima):**

1. **Saída oficial:** recomendo o PDF do servidor. A impressão do navegador fica parecida, mas não precisa ser idêntica.
2. **Rodapé das preliminares (NA, RAI, REAI):** que texto? Sugestão: número do documento à esquerda, "Versão Preliminar – sujeita a alterações" no centro e "Página X de Y" à direita. Leva o logotipo do GHC? Vale também para Parecer, Nota Técnica e Planejamento, que hoje já mandam "Versão Preliminar"?
3. **Tamanhos:** texto em 12pt ou 14pt? Tabelas em 9pt? Títulos em quanto?
4. **Numeração:** a capa e a nota introdutória contam? Mostram número?

**Reprodução:**

- Pegar uma SAI com questões numeradas e um RAI-P com nota de rodapé, gerar os três modos (tela, Ctrl+P e servidor) e guardar os PDFs como "antes".
- Confirmar se o servidor de produção (172.16.253.238) acessa `cdn.tailwindcss.com`. Se não acessar, SAI, OS, CA e Planejamento já saem sem estilo em produção e a Fase 2 vira urgente.

## Fase 1: correções rápidas (não dependem das decisões; podem ir numa versão de correção)

| # | O que fazer | Onde |
|---|---|---|
| 1.1 | Tirar as regras de fonte com `!important` (18pt e 12pt). Deixar só o estilo das legendas de imagem. | `backend/src/main/java/sisaudin/service/PdfGeneratorService.java`, linhas 31-35 e 304-308 |
| 1.2 | Usar a mesma margem inferior nas duas gerações: decidir antes da primeira se há `sup.footnote-ref`. | `PdfGeneratorService.java`, linhas 98, 160 e 274 |
| 1.3 | Ligar o sumário ao título pelo `href="#id"` do `.toc-link`, com `doc.getElementById`, em vez da comparação de texto com `contains`. | `PdfGeneratorService.java`, linhas 39-60 |
| 1.4 | Corrigir o título do item 2.5 no sumário para "CRITÉRIOS LEGAIS E DE REFERÊNCIA". | `frontend/src/pages/RelatorioPreliminar.jsx` linha 2644 e a equivalente em `RelatorioFinal.jsx` |
| 1.5 | Corrigir o nome do PDF da NA-P (`Relatorio_Preliminar_` passa a `Nota_Auditoria_Preliminar_`). | `frontend/src/pages/NotaPreliminar.jsx` linha 1066 |
| 1.6 | SAI: estilo de lista em `.sa-preview-page ol/ul` (recuo e numeração), `@page` com margem lateral real e sem `padding: 0 !important` na impressão. | `frontend/src/pages/Solicitacao.jsx` linhas 407 e 930-941 |
| 1.7 | SAI: converter as imagens em base64 antes de enviar ao servidor, como o RAI-P já faz. | `Solicitacao.jsx` linhas 385-387 |

**Resultado esperado:** PDF da SAI com fonte normal e números inteiros; sumário certo mesmo com nota de rodapé. A diferença entre tela e PDF continua até a Fase 2.

## Fase 2: um estilo único de documento

1. **Criar `frontend/src/styles/documento.css`** com as decisões da Fase 0:
   - fonte e tamanhos;
   - títulos `h2` e `h3`;
   - listas (`decimal`, `lower-alpha`, `upper-alpha`), tabelas, citações e legendas;
   - recuo de primeira linha, se a área quiser;
   - quebras de página (Fase 3).

   Tudo escopado em `.documento`. A tela, a impressão e o servidor usam este arquivo.
2. **Criar `frontend/src/utils/documentoPdf.js`** com `gerarPdfServidor(elemento, { docName, docVersion, comSumario })`, que:
   - clona o documento e converte as imagens em base64;
   - junta o CSS já compilado da página (regras de `document.styleSheets`, que incluem o Tailwind 4 e o `documento.css`) e o põe no `<head>`. Isso dispensa o Tailwind por CDN e as cópias de CSS de cada tela;
   - chama `/pdf/gerar` ou `/pdf/gerar-sem-sumario` e baixa o arquivo.
3. **Editor:** alinhar o tamanho do `frontend/src/components/RichTextEditor.jsx` (linhas 867-891, hoje 14pt) ao padrão escolhido.
4. **Telas:** apagar o `<style>` grande de cada `handleGerarPdf…` e o `<script src="https://cdn.tailwindcss.com">`, e chamar a função comum. Tirar as regras de fonte de cada tela que contradizem o `documento.css`.

## Fase 3: paginação, quebras e rodapé

1. **Quebras** no `documento.css`:
   - cada seção principal começa em página nova;
   - `break-inside: avoid` em `.rec-block`, `.matriz-box`, `.custom-image-figure`, `tr`, assinaturas e no bloco de prazo da SAI;
   - `break-after: avoid` em `h2` e `h3`, para o título não ficar sozinho no fim da página.
2. **Quebra manual (opcional):** botão "Quebra de página" no editor, que insere `<div class="quebra-pagina">`. Aparece como linha tracejada na tela e vira quebra na impressão e no PDF.
3. **Rodapé e número de página, com um só texto para os dois modos:**
   - **Servidor:** `footerTemplate` com o texto da Fase 0 e "Página `pageNumber` de `totalPages`". Margem inferior fixa de cerca de 18mm, ou cerca de 30mm com nota de rodapé, igual nas duas gerações.
   - **Impressão (Ctrl+P):** rodapé por CSS no `@page` (`@bottom-center`, `@bottom-right` com `counter(page)` e `counter(pages)`) com o mesmo texto. Funciona no Chrome/Edge 131 ou mais novo; no Firefox sai sem rodapé.
   - **Capa:** sem rodapé, com `@page :first` na impressão e, no servidor, cobrindo ou retirando o rodapé da página 1 com o PDFBox, se a área decidir assim.
4. **Notas de rodapé:** recalcular onde o PDFBox desenha as notas a partir da margem escolhida, para não sobrepor o rodapé de página.

## Fase 4: sumário na tela

- Na tela, mostrar "–" nos números do sumário, com a dica "numeração calculada no PDF". Retirar o `calculatePages` e as constantes de pixels das telas com sumário: RAI-P, RAI-F, NA-P, NA-F, Nota Técnica e Parecer.
- O número certo vem só do servidor (itens 1.2 e 1.3).
- Opcional: prévia paginada na tela com Paged.js. Fica fora deste plano pelo custo em documentos grandes.

## Fase 5: levar às 10 telas e limpar

- **Ordem:** SAI, depois RAI-P/REAI-P e NA-P (reclamações e rodapé pedido). Em seguida RAI-F, NA-F, Nota Técnica, Parecer, OS, CA e Planejamento.
- Retirar o html2pdf: botões do `DocumentPdfViewerModal.jsx` e o `utils/pdfUtils.js`.
- Reativar os botões "Imprimir" (hoje comentados) só se a área quiser a impressão do navegador como alternativa.
- **Fora do escopo:** `Nota.jsx` (tela antiga; as notas usam `NotaPreliminar`, `NotaFinal` e `NotaTecnica`) e os arquivos `copy`/`_backup`.

## Fase 6: testes e entrega

- **Testes:** casos novos em `docs/alteracoes-2026-10-27/TESTES-SISTEMA.html`. Para cada documento, comparar tela, Ctrl+P e servidor, e conferir:
  - tamanho da fonte;
  - números de lista inteiros;
  - quebras sem título sozinho ou tabela partida;
  - "Página X de Y";
  - rodapé das preliminares;
  - sumário certo, com e sem nota de rodapé e com os subitens 2.1 a 2.7.
- **Teste do backend:** compilar e subir uma cópia em outra porta, sem escrever em `backend/target` com a aplicação no ar.
- **Entrega:** regras, roteiro e checklist nesta pasta. Entrada nova no início de `frontend/src/data/versoes.js`. Atualizar o `CLAUDE.md` (padrão novo de PDF em "Armadilhas conhecidas" e esta entrega na lista).
- **Opcional, depois:** atualizar o Playwright para 1.49 ou mais novo (Chromium 131). O servidor passaria a usar o rodapé por CSS, e o `footerTemplate` sairia. Exige baixar o navegador novo no servidor de produção; ver se ele tem internet ou se é preciso instalar à mão.

## Fase 7: visualização em janela separada do formulário

Avaliação acrescentada em 18/11/2026. Permite editar de um lado e ver o documento em outra janela (útil com dois monitores). Fica **opcional**: um quarto botão ao lado de Editor, Dividido e Prévia.

### Como está hoje

- Doze telas de documento (SAI, OS, CA, Planejamento, Matriz, RAI-P/F, NA-P/F, Nota Técnica, Parecer e Reunião) têm o mesmo esquema:
  - três modos, "Editor", "Dividido" e "Prévia" (`layoutMode`, `RelatorioPreliminar.jsx` linha 366);
  - a prévia escrita dentro do componente da tela, que tem de 600 a 2.960 linhas;
  - no modo Dividido, clicar numa seção do formulário rola a prévia até ela (`RelatorioPreliminar.jsx` linhas 372-394).
- A prévia é procurada por `document.getElementById` (10 vezes só no RAI-P), em três lugares:
  - no cálculo das páginas do sumário;
  - na geração do PDF no servidor (`document-preview-container`);
  - na rolagem do modo Dividido.
- Já existe uma "Nova Janela HTML" no `DocumentPdfViewerModal.jsx` (linhas 25-81). Ela copia o HTML da prévia, mas não leva o CSS do sistema, só a fonte Inter. Por isso sai diferente da tela, e quase nenhuma tela mostra esse modal hoje.
- **Achado:** no modo "Editor" a prévia fica oculta (`hidden`) e tem altura zero. Os números do sumário calculados nesse modo já saem errados hoje.

### Três formas de fazer

**A. Cópia estática numa janela nova (pequeno).** Abre uma janela com uma cópia da prévia e de todo o CSS da página, conserto da "Nova Janela HTML" atual.

- **Prós:** quase não mexe nas telas (um componente comum e um botão por tela).
- **Contras:** é uma foto: não acompanha o que se digita, e é preciso clicar de novo para ver a mudança.
- **Serve para:** ver ou imprimir o documento numa tela maior. Não serve para editar com a prévia ao lado.

**B. Prévia ao vivo na janela separada (médio, recomendado).** A tela continua dona da prévia, mas a desenha na outra janela (`window.open` + `createPortal` do React). Tudo o que se digita aparece na hora, sem salvar.

- **Mudanças em cada tela:**
  - pôr a prévia numa variável e trocar o destino: no painel, como hoje, ou na janela. Com a janela aberta, o formulário ocupa a tela toda;
  - trocar os `document.getElementById` da prévia por uma função que procura no documento da janela quando ela está aberta. Se a Fase 4 tirar o cálculo de páginas da tela, sobram só a geração do PDF e a rolagem.
- **Componente comum `JanelaDocumento`, que precisa:**
  - copiar para a janela os estilos da página. Em produção são arquivos `<link>`; em desenvolvimento, o Vite injeta `<style>` aos poucos, então a cópia tem de acompanhar as novidades;
  - acertar o endereço base, para as imagens e anexos carregarem;
  - fechar a janela ao sair da tela ou trocar de documento;
  - avisar quando o navegador bloquear a janela;
  - oferecer "Imprimir" na própria janela.
- **Rolagem do modo Dividido:** pode continuar funcionando, rolando a janela até a seção.
- **A testar:** links do sumário e cliques dentro da janela (o React 19 trata eventos em portais, mas é preciso confirmar no navegador da área), além do fechamento do formulário com a janela aberta.
- **Ganho extra:** a janela é o lugar natural para uma futura prévia paginada (Paged.js, Fase 4 opcional), porque o peso dela não deixaria o formulário lento.

**C. Rota própria de visualização (grande; arquitetura certa a longo prazo).** Uma página `/documento/{tipo}/{id}/visualizar` lê o documento do banco e o mostra.

- **Prós:**
  - a prévia vira um componente separado e reaproveitável. Daria para ver o documento pela lista de itens, sem abrir o formulário, e usar o mesmo componente na geração do PDF;
  - as telas de 2.000 a 3.000 linhas encolhem.
- **Contras:**
  - mostra o que está salvo, não o que está sendo digitado. O RAI-P, RAI-F, as notas e o Parecer salvam sozinhos, então o atraso é pequeno; as outras telas mostrariam só depois de salvar. Para ficar ao vivo, seria preciso avisar a janela a cada mudança (`BroadcastChannel`);
  - exige extrair a prévia de cada uma das telas, que é o maior trabalho e o maior risco de quebrar algo.

### Comparação

| | A. Cópia | B. Ao vivo | C. Rota própria |
|---|---|---|---|
| Acompanha a digitação | Não | Sim | Só o que foi salvo (ao vivo com trabalho extra) |
| Mudança por tela | Botão | Média (variável da prévia + `getElementById`) | Grande (extrair a prévia) |
| Risco de regressão | Baixo | Médio | Alto |
| Ver sem abrir o formulário | Não | Não | Sim |
| Ajuda no restante do plano | Pouco | Sim (lugar para a prévia paginada) | Muito (mesmo componente para tela e PDF) |

### Efeitos em outros pontos

- **Dependências deste plano:** fazer depois da Fase 2. Com o CSS único (`documento.css`), copiar os estilos para a janela fica simples e o resultado bate com o PDF. Se a Fase 4 tirar o cálculo de páginas da tela, o modo B fica bem mais barato.
- **Segurança (`docs/seguranca/PASSO-A-PASSO-SEGURANCA.md`):** a janela é do mesmo endereço e enxerga o mesmo login. Para A e B, nada muda quando o plano de segurança for aplicado. Em C, a rota nova precisa ser protegida como as outras.
- **Uso:** em notebook, o modo Dividido continua sendo o melhor; por isso a janela é opcional.
- **Testes e entrega:**
  - **testes:** casos novos no `TESTES-SISTEMA.html` (abrir, digitar, imprimir, fechar o formulário, trocar de documento, janela bloqueada);
  - **registro:** entrada em `versoes.js`.

### Recomendação

Fazer o modo **B** como piloto no **RAI-P**, depois das Fases 1 e 2, e então replicar nas outras telas. É o único modo que atende "editar de um lado e ver do outro" sem reescrever as telas.

O modo **C** fica para quando houver uma refatoração das telas: aí a prévia separada serve também ao PDF e à visualização pela lista de itens.

Os prazos dependem das respostas da Fase 0 e do quanto cada tela difere, por isso não foram estimados.

---

## Ordem sugerida

1. **Fase 1** já resolve as reclamações mais visíveis e pode sair sozinha.
2. **Fases 2 e 3** dependem das respostas da Fase 0 e devem ir juntas.
3. **Fases 4 a 6** vêm em seguida.
4. **Fase 7** (janela separada) começa depois da Fase 2, com piloto no RAI-P. Se a Fase 4 já tiver tirado o cálculo de páginas da tela, fica mais barata.

## Roteiro de execução (após as decisões de 18/11)

Cada etapa termina com teste numa cópia do backend em outra porta e com a comparação dos PDFs "antes" e "depois". Só então começa a próxima.

**Etapa 0: preparação**
- Gerar os PDFs "antes" (uma SAI com questões numeradas e um RAI-P com nota de rodapé, nos três modos).
- Confirmar se o servidor de produção acessa `cdn.tailwindcss.com`.

**Etapa 1: correções rápidas (Fase 1, itens 1.1 a 1.7)**
- Backend e front. Pode virar uma versão de correção sozinha.

**Etapa 2: padrão do documento, com piloto no RAI-P/REAI-P (Fases 2 e 3)**
- `documento.css` com os tamanhos decididos: texto 12pt; títulos (`h2`, `h3`) 14pt; título de ilustração/tabela 12pt; linha "Fonte:" 8pt. O editor também passa a 12pt.
- Folha timbrada no PDF do servidor:
  - logotipo no cabeçalho;
  - faixa e textos no rodapé ("Versão Preliminar" à esquerda, "Página X de Y" à direita);
  - capa e nota introdutória contam na numeração, mas sem número.
- **Como fazer no servidor:** o modelo de rodapé do Playwright (`footerTemplate`) não consegue esconder o número só em algumas páginas, e não baixa imagens por endereço. Por isso, o cabeçalho e o rodapé passam a ser desenhados pelo PDFBox no PDF final, como já é feito com as notas de rodapé. As margens superior e inferior ficam reservadas para eles. A primeira página numerada é achada por um marcador no início do sumário, da mesma forma que os títulos do sumário.
- Impressão (Ctrl+P): mesma aparência por `@page`, com a capa e a nota numa página nomeada sem número. Melhor esforço, porque a saída oficial é o servidor.
- Na tela, a prévia não é paginada: mostra o cabeçalho no topo e a faixa no pé do documento, só para dar a aparência.
- Regras de quebra de página e sumário pelo `href` (já na Etapa 1).

**Etapa 3: sumário na tela (Fase 4)**
- No RAI-P, "–" no lugar dos números estimados; retirar o `calculatePages`.

**Etapa 4: janela separada, piloto no RAI-P (Fase 7, modo B)**
- Componente `JanelaDocumento` e o botão no RAI-P.

**Etapa 5: levar as Etapas 2 e 3 às outras telas (Fase 5)**
- NA-P, depois RAI-F, NA-F, Nota Técnica, Parecer, SAI, OS, CA e Planejamento.
- Retirar o html2pdf.
- A janela separada só vai para as outras telas depois que o piloto for aprovado.

**Etapa 6: testes e entrega (Fase 6)**
- Casos no `TESTES-SISTEMA.html`, entrada em `versoes.js`, pasta da entrega, `CLAUDE.md`.

## Questões em aberto (respondidas em 18/11/2026)

1. **Faixa "www.ghc.com.br":** fica, com "Versão Preliminar" e "Página X de Y" acima dela.
2. **Capa:** não leva o rodapé. Interpretação aplicada: a capa fica sem cabeçalho e sem rodapé da folha timbrada e mantém o próprio logotipo.
3. **Versões finais:** não têm "Versão Final" no rodapé. Interpretação aplicada: fora das preliminares (NA-P, RAI-P, REAI-P), o rodapé tem só a faixa e "Página X de Y"; vale para RAI-F, NA-F, SAI, OS, CA, Planejamento, Parecer e Nota Técnica, todos na folha timbrada.
4. **Texto dentro das tabelas:** 10pt.
5. **Título e "Fonte:" de tabelas:** criar o recurso no editor.
6. **Títulos da capa:** ficam fora da regra dos 14pt.
7. **Entrega:** a Etapa 1 não vai sozinha para produção. Número de versão proposto: 2026.11.2 (a confirmar).

## O que foi aplicado (18/11/2026)

**Backend** (`PdfGeneratorService.java`; imagens em `backend/src/main/resources/timbrado/`):
- Sem regras de fonte forçadas; o Jsoup não "embeleza" mais o HTML (as quebras que ele inseria viravam linhas em branco nos textos com `white-space: pre-line` da SAI, OS e CA: a SAI de teste caiu de 9 para 7 páginas e o título "IV." deixou de ficar sozinho no fim da página).
- Folha timbrada desenhada com o PDFBox em todas as páginas, menos a capa: logotipo no cabeçalho; "Versão Preliminar" (quando enviada), "Página X de Y" e a faixa no rodapé. A numeração visível começa no sumário (`#page-sumario` ou `[data-pdf-inicio-numeracao]`); capa e nota introdutória contam no total.
- Margens 30/15/26/15 mm (50 mm embaixo quando há nota de rodapé), iguais nas duas gerações; A4 como padrão; notas de rodapé entre o texto e o rodapé, sem invadi-lo.
- Sumário ligado ao título pelo `href="#id"`.
- Fonte do rodapé: Calibri (Windows) ou Carlito (Linux); sem nenhuma das duas, Helvetica.

**Front:**
- `src/styles/documento.css` (importado em `main.jsx`): tamanhos decididos, listas, quebras de página, margens de impressão, "–" no sumário da tela, sem ligaduras tipográficas (com elas o texto copiado do PDF perdia o "ti"), recuo de primeira linha (`documento-recuo`) e correção das páginas em branco do RAI-F/NA-F (`min-height: 100vh` nas páginas).
- `src/utils/documentoPdf.js`: `gerarPdfServidor` envia o HTML com todo o CSS da página; as 10 telas usam essa função (o CSS copiado à mão e o Tailwind por CDN saíram).
- As 10 telas: classe `documento` no contêiner da prévia (`documento-simples` em SAI, OS, CA e Planejamento; `documento-recuo` em RAI-F, NA-F, CA e Planejamento); logotipo e faixa da prévia das telas simples marcados como `timbrado-tela` (só na tela).
- Correções pontuais: título 2.5 do sumário (RAI-P, RAI-F e NA-F); nome do PDF da NA-P, NT e Parecer (era `Relatorio_Preliminar_…`).
- Editor (`RichTextEditor.jsx`): 12pt; tabelas em 10pt; "Fonte:" das figuras em 8pt; botões "Título/Fonte Tab." e "Quebra Pág.".
- Janela separada (Fase 7, modo B) no RAI-P/REAI-P: `components/JanelaDocumento.jsx` e botão "Janela".
- Retirados os botões de html2pdf do `DocumentPdfViewerModal.jsx` e o `utils/pdfUtils.js`. A dependência `html2pdf.js` continua no `package.json` (sem uso).

**Diferenças em relação ao roteiro:**
- O `calculatePages` das telas com sumário não foi retirado: os números ficam escondidos na tela por CSS ("–"). Retirar o código fica para uma limpeza futura.
- Ctrl+P: sem a folha timbrada (melhor esforço, como previsto). "Página X de Y" só no Chrome/Edge 131 ou mais novo.
- Na tela, a prévia dos relatórios não ganhou logotipo nem faixa: eles aparecem só no PDF.

**Testes feitos** (banco local, backend na 8080 e front na 5173):
- Teste direto do serviço com HTML sintético (capa, nota, sumário, nota de rodapé, lista, tabela com título/fonte, quebra manual).
- Teste pela tela, com navegador automatizado, nas 10 telas: RAI-P 9, NA-P 7, RAI-F 11, NA-F 8, Nota Técnica 5, Parecer 2, SAI 36, OS 5, CA 6 e Planejamento 7. Conferidos rodapé, numeração, sumário e páginas em branco.
- Janela separada no RAI-P: abrir, gerar PDF pela janela, fechar e a prévia voltar.
- Ctrl+P simulado no RAI-P e na SAI.
- Abrir o RAI-P no teste disparou o salvamento automático da tela, que gravou os mesmos dados no banco local (comportamento que já existia).

**Pendências para homologação:**
- Rodar o grupo PDF (PDF-01 a PDF-10) do `TESTES-SISTEMA.html`.
- Servidor Linux: instalar a fonte Carlito (pacote `fonts-crosextra-carlito` ou equivalente), que tem as medidas da Calibri; sem ela, o Chromium usa outra fonte e a paginação muda.
- Confirmar o número da versão (2026.11.2 proposto em `versoes.js`).

## Arquivos envolvidos

- Backend: `PdfGeneratorService.java` (e, se atualizar o Playwright, `pom.xml`).
- Comuns: `index.css`, `RichTextEditor.jsx`, `DocumentPdfViewerModal.jsx`, `utils/pdfUtils.js`; novos `styles/documento.css`, `utils/documentoPdf.js` e, na Fase 7, `components/JanelaDocumento.jsx`.
- Telas: `Solicitacao.jsx`, `RelatorioPreliminar.jsx`, `RelatorioFinal.jsx`, `NotaPreliminar.jsx`, `NotaFinal.jsx`, `NotaTecnica.jsx`, `Parecer.jsx`, `OrdemServico.jsx`, `Comunicacao.jsx`, `Planejamento.jsx`. Na Fase 7, também `MatrizAchados.jsx` e `ReuniaoBuscaConjunta.jsx`, que têm o mesmo esquema de prévia.

##Respostas para serem encaminhadas na segunda 19/11

Respostas das questões:
1. Mantem o espaçamento simples. número de página desde a introdução.
2. Margens: 18/11; Fonte 18/11; Título e fonte de figuras/tabelas: 18/11; Nota de rodapé: 18/11; Número de página 18/11; Capa na contagem: não conta; Numeração de seção: 18/11; Citação longa:18/11; recuo e alinhamento: ABNT em todos. 