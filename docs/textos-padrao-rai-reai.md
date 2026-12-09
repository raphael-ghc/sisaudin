# Textos padrão dos campos do RAI/REAI

Fontes: o modelo `Modelo_RAI xx.xx_versão final` (Word, vale para RAI e REAI, preliminar e final) e os textos que já estão no código.

Na coluna "Situação":
- **fixo**: texto em preto no modelo. Entra como está.
- **com marcador**: texto do modelo com partes em vermelho ou "x". Elas viram `[marcadores]`, que o sistema pode preencher com dados do item.
- **exemplo**: o modelo traz o texto só como exemplo ("Este é apenas um exemplo"). Não vira texto padrão; o campo fica vazio ou é preenchido com dados do sistema.

## Quando o texto padrão é usado

- Os textos entram **só na criação do Relatório Preliminar**: o estado inicial dos campos em `RelatorioPreliminar.jsx`, a partir da linha 441.
- O **Final** não recebe texto padrão. Na criação, ele copia do Preliminar `introducao`, `consideracoes`, os sete `plan*`, `planTextoInicial`, `preliminaresTextoInicial` e `constatacoesTextoInicial`, além das informações, constatações e anexos (`RelatorioFinalService.java:88-167`). Campo vazio no Preliminar continua vazio no Final.
- A exceção são os **reportes** (manifestação e posicionamento), que só existem no Final (item 12).
- No RAI-P, a introdução e as considerações começam na tela com um texto provisório: "Este relatório tem como objetivo avaliar as inconformidades listadas na última verificação..." e "Considerações finais da auditoria...". Esse texto não chega a ser gravado: ao carregar, a tela troca o conteúdo pelo que veio do servidor, vazio num relatório novo (`RelatorioPreliminar.jsx:858-859`).
- Quem cria o RAI-P é o backend (`RelatorioPreliminarService.criarParaItemTrabalho`), quando a tela pede o relatório do item. É aí que os textos padrão devem entrar.

## Lista por campo

### 1. Introdução (`introducao`)

Situação: com marcador, e o 2º e 3º parágrafos são exemplo.

```html
<p>Este trabalho visa atender o <strong>item PAINT [ano]/[nº do item]</strong>, do Grupo Hospitalar Conceição S.A. (GHC) e suas filiais, e versa sobre o macroprocesso e tema "<strong>[macroprocesso]: [objeto auditado]</strong>".</p>
<p>[Desenvolver aqui um ou dois parágrafos que possam introduzir o assunto que será objeto de auditoria.]</p>
<p>[Inserir neste parágrafo um resumo dos achados neste trabalho.]</p>
<p>Importante ressaltar que a Auditoria tem como foco principal os riscos organizacionais que possam vir a causar algum prejuízo aos objetivos do GHC, inclusive riscos legais e de imagem, o que vem a dialogar com a área de conformidade.</p>
<p>No <strong>Capítulo 2</strong> apresentamos o <u>planejamento da auditoria</u>, a partir dos principais riscos identificados.</p>
<p>No <strong>Capítulo 3</strong> apresentamos algumas <u>informações preliminares</u>, que são essenciais para compreensão do objeto auditado.</p>
<p>No <strong>Capítulo 4</strong> detalhamos as <u>constatações de auditoria e suas respectivas recomendações</u>, visando o cumprimento da legislação, o aprimoramento dos processos operacionais e dos controles internos, atenuando, dessa forma, os riscos envolvidos.</p>
<p>No <strong>Capítulo 5</strong> apresentamos as <u>considerações finais</u> desta Auditoria Interna.</p>
<p>O <strong>Anexo A</strong> traz o <strong>"Plano de Ação"</strong>, contendo as respectivas recomendações para mitigar e/ou eliminar as falhas e ou fragilidades apontadas, bem como os prazos de implementação sugeridos à(s) área(s).</p>
```

- Os marcadores do 1º parágrafo podem vir do item de trabalho: ano e número do PAINT, macroprocesso e objeto auditado.
- Os marcadores do 2º e 3º parágrafos ficam como estão, para o auditor reescrever. O modelo traz como exemplo do 3º: "Durante a execução dos trabalhos foram verificadas fragilidades nos controles internos…". Esse exemplo não deve virar texto padrão.
- **REAI** (decidido em 09/12): o item EXTRA é "item Extra PAINT". A frase fica "Este trabalho visa atender o **item Extra PAINT [ano]/[nº do item]**, do Grupo Hospitalar Conceição S.A. (GHC)…".
- O parágrafo do Capítulo 3 só se aplica quando o relatório tem informações preliminares; o capítulo é opcional, segundo o comentário u11 do modelo.

### 2. Texto inicial do Planejamento (`planTextoInicial`)

Situação: fixo.

```html
<p>Neste capítulo detalhamos o planejamento, especificando os objetivos, os riscos envolvidos, o escopo, os critérios legais e de referência, os principais procedimentos e a seleção da amostra nesta Auditoria.</p>
```

Hoje o campo começa vazio, e a prévia mostra "Preencha o texto inicial do planejamento no editor...".

### 3. 2.1 Objetivo da Auditoria (`planObjetivo`)

Situação: com marcador.

```html
<p>O objetivo da auditoria no presente trabalho foi [objetivo da auditoria].</p>
```

O modelo pede o objetivo do PAINT (comentário u4). O marcador pode vir de `itemTrabalho.objetivoAuditoria`, o mesmo campo que o código antigo usava na SAI.

### 4. 2.2 Riscos Envolvidos (`planRiscos`)

Situação: a frase de abertura é fixa; a lista é exemplo.

```html
<p>A partir do estudo dos principais objetivos e fluxos, identificamos os seguintes riscos, que serão objeto de atuação desta Auditoria:</p>
<ul><li>[risco];</li><li>[risco]; e</li><li>[risco].</li></ul>
```

A lista pode ser montada com os riscos das questões do Planejamento (`planejamento_questao_tipo_risco`). Os exemplos do modelo vêm de uma auditoria de absenteísmo e não servem como padrão: "Descumprimento de normas legais e institucionais", "Fragilidades nos controles internos de pessoal" etc.

### 5. 2.3 Escopo da Auditoria (`planEscopo`)

Situação: exemplo.

O modelo não tem frase fixa. O campo pode começar vazio ou com o escopo do Planejamento (seção V Objeto e Escopo).

### 6. 2.4 Limitações de Escopo (`planLimitacoes`)

Situação: o modelo dá duas opções.

Sem limitação (texto padrão sugerido):

```html
<p>O objetivo da presente Auditoria foi plenamente alcançado, dentro do escopo previamente definido. Não houve qualquer restrição à atuação da Equipe de Auditoria, tendo sido disponibilizados, de forma tempestiva, as informações, processos e documentos disponíveis.</p>
```

Com limitação (exemplo; o auditor escreve):

```html
<p>O cumprimento integral do objetivo desta Auditoria Interna sofreu limitações pela ausência de retorno tempestivo à Solicitação de Auditoria Interna (SAI) nº [nº/ano].</p>
```

### 7. 2.5 Critérios Legais e de Referência (`planCriterios`)

Situação: a frase de abertura é fixa; a lista é exemplo.

```html
<p>Utilizou-se como critérios legais e de referência de auditoria, os seguintes normativos:</p>
<ul><li>[normativo];</li><li>[normativo]; e</li><li>[normativo].</li></ul>
```

A lista pode vir dos critérios das questões do Planejamento.

### 8. 2.6 Principais Procedimentos (`planProcedimentos`)

Situação: a frase de abertura é fixa; a lista é exemplo.

```html
<p>As principais técnicas e procedimentos de auditoria utilizados foram os seguintes:</p>
<ol type="a"><li>[técnica];</li><li>[técnica]; e</li><li>[técnica].</li></ol>
```

A lista pode vir das técnicas das questões do Planejamento (`planejamento_questao_tecnica`). Os exemplos do modelo são: Análise documental, Teste de Observação, Indagação, Entrevistas, Procedimentos analíticos e Benchmarking.

### 9. 2.7 Seleção da Amostra (`planAmostra`)

Situação: o 1º parágrafo é exemplo; o 2º é fixo.

```html
<p>Os trabalhos da auditoria foram realizados [período/anos].</p>
<p>Informamos que os dados e procedimentos da seleção da amostra se encontram em planilhas constantes nas pastas de papéis de trabalho do presente relatório.</p>
```

### 10. Texto inicial das Informações Preliminares (`preliminaresTextoInicial`)

Situação: fixo.

```html
<p>A fim de melhor elucidar, abordaremos informações gerais consideradas relevantes e que deram suporte à execução deste trabalho de auditoria.</p>
```

Hoje a prévia mostra outra frase quando o campo está vazio: "Abaixo são detalhadas as informações preliminares levantadas pela equipe de auditoria." Ela está em `RelatorioPreliminar.jsx:2623` e `RelatorioFinal.jsx:2753`. Convém trocar pela frase do modelo.

### 11. Texto inicial das Constatações (`constatacoesTextoInicial`)

Situação: fixo.

```html
<p>Considerando os fatos identificados, através das técnicas e procedimentos aplicados às questões de auditoria elencadas no Programa de Trabalho, contidas no escopo deste relatório, apresentamos as constatações e as respectivas recomendações, que visam aprimorar os processos operacionais e os controles internos, procurando mitigar, dessa forma, os riscos envolvidos.</p>
```

Hoje a prévia mostra outra frase quando o campo está vazio: "Abaixo são detalhadas as inconformidades mapeadas pela equipe técnica…". Ela está em `RelatorioPreliminar.jsx:2638` e `RelatorioFinal.jsx:2768`. Convém trocar pela frase do modelo.

### 12. Reportes da recomendação (só no Final)

Situação: exemplo; o modelo marca os dois textos como exemplo (u12 a u19).

Hoje o reporte novo começa com "Insira a manifestação aqui..." (`RelatorioFinal.jsx:1394`). Sugestão por tipo:

Manifestação da área (`tipo = 'auditada'`):

```html
<p>Na Reunião de Busca Conjunta de Soluções (RBCS), realizada em [data], a área concordou com esta recomendação e com o prazo sugerido.</p>
```

Posicionamento da AUDIN (`tipo = 'auditoria'`):

```html
<p>Mediante a concordância da área auditada em relação a esta recomendação, será formalmente finalizado o presente Relatório e encaminhado para conhecimento, acompanhamento e adoção das providências cabíveis.</p>
```

### 13. Considerações Finais (`consideracoes`)

Situação: os dois primeiros parágrafos são exemplo; o último é fixo, com marcador.

```html
<p>[Desenvolver aqui um ou dois parágrafos que possam concluir o assunto tratado neste trabalho.]</p>
<p>Assim, propõe-se o encaminhamento do presente relatório à [gerência(s) destinatária(s)] para a apreciação e/ou adoção do Plano de Ação proposto (Anexo A).</p>
```

O marcador da gerência pode vir das gerências destinatárias do relatório.

## Textos fixos da prévia (não são campos)

Ficam no desenho da prévia, não no editor:

| Trecho | Situação no código |
|---|---|
| Nota Introdutória (página 2) | Já igual ao modelo (`RelatorioPreliminar.jsx:2552-2564`, `RelatorioFinal.jsx:2682-2694`). |
| "Responsáveis por este Relatório de Auditoria:" | O código usa "Responsáveis por este trabalho de Auditoria:" (`RelatorioPreliminar.jsx:2708`). |
| Aprovação do gerente: "Tendo orientado o planejamento desta auditoria, acompanhado a execução e supervisionado a elaboração deste Relatório, aprovo a documentação de auditoria que consubstancia o presente documento." | Não existe no código. |
| Título do anexo: "ANEXO A: PLANO DE AÇÃO – [RAI/REAI] Nº XX/202X" | Conferir a sigla e o número na prévia. |

## Textos padrão de outros documentos já no código

Estão aqui para referência; não são do RAI/REAI.

- **SAI**: `SolicitacaoService.java:25-30` (`ORIENTACOES_PADRAO`, `INFORMACOES_PADRAO`). O texto completo de "O que visa este trabalho" ficou só no arquivo antigo `frontend/src/NovoUltimaVersaoComConstRecomendacoes.txt:2099`: "O presente trabalho de Auditoria Interna visa avaliar o Grupo Hospitalar Conceição quanto ao cumprimento das diretrizes e parâmetros para implementação e aperfeiçoamento da [objeto auditado] nas empresas estatais federais conforme o [objetivo da auditoria]."
- **OS** (Orientações Gerais, 7 itens) e **Carta de Apresentação**: no mesmo arquivo antigo, linhas 2088 e 2118.
- **NA-P, NA-F, Nota Técnica e Parecer**: começam com o mesmo texto provisório do RAI ("Este relatório tem como objetivo avaliar as inconformidades…").

## Decisões (09/12/2026)

1. O REAI é item Extra PAINT: a introdução diz "item Extra PAINT [ano]/[nº]".
2. Onde o modelo só traz exemplos, o campo recebe só a frase de abertura e os marcadores. A integração do Planejamento e da Matriz com o relatório vai ser avaliada, porque esses dados vão passar para o relatório em algum momento.
3. O sistema preenche os marcadores para os quais há dado no item ou num documento anterior. Antes, é preciso avaliar a consistência e o que acontece quando o dado muda no outro documento.
4. A prévia e o PDF indicam os marcadores não substituídos.
5. Os relatórios já gravados não serão corrigidos.

A análise de impacto e o plano estão em [textos-padrao-rai-reai-plano.md](textos-padrao-rai-reai-plano.md).
