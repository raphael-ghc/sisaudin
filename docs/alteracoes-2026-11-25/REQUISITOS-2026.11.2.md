# Documento de requisitos — Sisaudin 2026.11.2

| | |
|---|---|
| Versão do sistema | 2026.11.2 (sobre a 2026.11.1.0.2, em produção) |
| Ramo | `patch-pdf-documentos` (vai para o `main` depois de aprovado na homologação) |
| Entregas incluídas | 18/11, 19/11, 24/11, 25/11 e 30/11/2026 |
| Situação | Em homologação (1ª rodada com falhas corrigidas em 30/11) |
| Documentos relacionados | `REGRAS-NEGOCIO-2026.11.2.md`, `CASOS-TESTE-2026.11.2.md`, `CHECKLIST-2026.11.2.html` (implantação) |
| Origem detalhada | `docs/alteracoes-2026-11-18/PLANO-PDF-DOCUMENTOS.md`, `docs/alteracoes-2026-11-19/PLANO-ESPACAMENTO-ANEXOS-IMAGENS.md`, `docs/alteracoes-2026-11-24/CORRECAO-ARRASTO-ORDEM-NAF.md`, `docs/alteracoes-2026-11-30/PLANO-FALHAS-HOMOLOGACAO.md` |

## 1. Objetivo

A versão 2026.11.2 resolve três grupos de problemas:

1. **O documento gerado não era igual ao da tela.** A letra saía maior, os números das listas eram cortados, o sumário vinha com páginas erradas e não havia rodapé nem numeração. O PDF passa a sair na folha timbrada do GHC, com o mesmo tamanho de letra e o mesmo espaçamento da tela, segundo os padrões da ABNT adotados pela área.
2. **Dados eram alterados ou perdidos sem aviso:**
   - imagens grandes impediam o salvamento;
   - arrastar itens podia alterar um relatório de outro item;
   - a ordem dos itens não era gravada;
   - a Nota de Auditoria Final nascia vazia e sem número.
3. **Faltavam funções que o menu já oferecia:** a Reunião e a Visita Técnica, além da prévia em outra janela e de ajustes do Planejamento.

## 2. Escopo

**Telas atingidas:**
- RAI/REAI Preliminar (RAI-P) e Final (RAI-F);
- Nota de Auditoria Preliminar (NA-P) e Final (NA-F);
- Nota Técnica (NT);
- Parecer;
- Solicitação de Auditoria (SAI);
- Ordem de Serviço (OS);
- Comunicação de Auditoria (CA);
- Planejamento;
- Reunião e Visita Técnica (novas);
- lista de itens de trabalho.

**Fora do escopo:**
- **Papéis de trabalho ligados por id**, em vez da posição. O plano está em `docs/alteracoes-2026-11-24/PLANO-ANEXOS-POR-ID.md` e ainda não foi aplicado.
- **Correções de segurança** (login na API, chaves JWT). Plano em `docs/seguranca/PASSO-A-PASSO-SEGURANCA.md`.
- **Folha timbrada na impressão do navegador (Ctrl+P):** fica como melhor esforço, porque o documento oficial é o PDF do servidor.
- **Prévia paginada ao vivo** (Paged.js).
- **Matriz de Achados e Reunião de Busca Conjunta:** não recebem a janela separada.

## 3. Partes interessadas

| Parte | Interesse |
|---|---|
| Área de auditoria interna (auditores e gerência) | Documentos oficiais corretos, sem perda de dados |
| Responsável pela homologação | Casos de teste e critérios de aceite claros |
| TI / responsável pela implantação | Mudanças de banco, servidor e plano de volta (`CHECKLIST-2026.11.2.html`) |

## 4. Requisitos funcionais

Prioridade: **A** (obrigatório para a versão), **M** (importante), **B** (desejável). As regras de negócio citadas estão no documento de regras.

### 4.1 PDF oficial e folha timbrada

| ID | Requisito | Prior. | Regras | Origem |
|---|---|---|---|---|
| RF-01 | O botão "Gerar PDF no Servidor" gera o documento oficial em todas as telas de documento, a partir da mesma prévia mostrada na tela. | A | RN-01 | 18/11 |
| RF-02 | O PDF sai na folha timbrada do GHC em todas as páginas, menos a capa: logotipo no alto e faixa "www.ghc.com.br" no pé. | A | RN-02, RN-03 | 18/11 |
| RF-03 | O rodapé mostra "Página X de Y" à direita. Nas versões preliminares (NA-P, RAI-P, REAI-P), mostra também "Versão Preliminar" à esquerda. | A | RN-04, RN-05 | 18/11 |
| RF-04 | O sumário do PDF mostra a página real em que cada título caiu. Na tela, os números do sumário aparecem como "–". | A | RN-06 | 18/11 |
| RF-05 | Tamanhos de letra iguais na tela, na prévia e no PDF: texto 12, títulos 14, texto de tabela 10, título de figura e de tabela 12, linha "Fonte:" 8 e nota de rodapé 10. | A | RN-07 | 18/11 e 19/11 |
| RF-06 | Margens do PDF: 30 mm em cima, 26 mm embaixo e 15 mm dos lados. A margem de baixo é maior quando há nota de rodapé. | A | RN-08 | 18/11, 26/11 |
| RF-07 | Quebras automáticas: título não fica sozinho no fim da página, e linha de tabela, figura, quadro do Plano de Ação, recomendação, assinatura e citação não são partidos. | M | RN-09 | 18/11 |
| RF-08 | Nota de rodapé no pé da página da chamada, sem cobrir o rodapé da folha timbrada. | M | RN-08 | 18/11 |
| RF-09 | Palavras longas sem espaço (endereços, nomes de arquivo) são quebradas dentro da margem, na prévia e no PDF, inclusive nos quadros do Anexo A e nas seções VI e VII do Planejamento. | A | — | 25/11, 02/12 |
| RF-10 | A capa do RAI/REAI Final é igual à do Preliminar. A Comunicação de Auditoria tem as mesmas margens dos outros documentos. | M | — | 25/11 |
| RF-11 | Os botões "Visualizar PDF" e "Baixar PDF", que geravam o PDF como imagem, são retirados. | M | RN-01 | 18/11 |
| RF-12 | O arquivo baixado tem o nome do documento (por exemplo "NA 05_2025.pdf"). | B | — | 18/11 |

### 4.2 Espaçamento e ABNT

| ID | Requisito | Prior. | Regras | Origem |
|---|---|---|---|---|
| RF-13 | Linhas em espaço simples e 1,5 linha entre parágrafos, iguais no editor, na prévia e no PDF, sem precisar de linha em branco. | A | RN-10 | 19/11 |
| RF-14 | Texto justificado; recuo de 1,25 cm na primeira linha só onde quem edita ligar pelo botão de recuo (não automático desde 02/12). Citação longa com recuo de 4 cm, letra menor e espaço simples. | A | RN-10 | 19/11, 02/12 |
| RF-15 | Títulos numerados sem ponto depois do número ("1 INTRODUÇÃO", "2.1 OBJETIVO DA AUDITORIA"), no corpo e no sumário. | A | RN-10 | 19/11 |

### 4.3 Editor de texto

| ID | Requisito | Prior. | Regras | Origem |
|---|---|---|---|---|
| RF-16 | O botão "Título/Fonte Tab." inclui o título acima e a fonte abaixo da tabela em que está o cursor. Deixar os dois em branco remove. | M | RN-07 | 18/11 |
| RF-17 | O botão "Quebra Pág." faz o texto seguinte começar numa página nova do PDF. No editor e na prévia, a quebra aparece como linha tracejada. | M | RN-11 | 18/11, 30/11 |
| RF-18 | Enter cria um novo parágrafo, com o espaço automático, igual no editor, na prévia e no PDF (inclusive quando o texto é dividido depois de digitado). | M | RN-10 | 19/11, 02/12 |

### 4.4 Imagens no texto

| ID | Requisito | Prior. | Regras | Origem |
|---|---|---|---|---|
| RF-19 | Imagens coladas ou arrastadas nos campos de texto são gravadas no servidor como arquivo. O documento salva sem erro, qualquer que seja o tamanho da imagem. | A | RN-12, RN-13 | 19/11 |
| RF-20 | As imagens que já estavam dentro dos textos são convertidas em arquivo na primeira subida da versão, sem perda. | A | RN-14 | 19/11 |

### 4.5 Papéis de trabalho e anexos

| ID | Requisito | Prior. | Regras | Origem |
|---|---|---|---|---|
| RF-21 | Os arquivos dos campos de texto passam a se chamar "papéis de trabalho" (botão "+ Papel de trabalho") e não saem no documento. | A | RN-15 | 19/11 |
| RF-22 | Nos anexos adicionais do tipo arquivo, PDF, Word e Excel aparecem listados (nome e formato) e imagens aparecem inteiras. | A | RN-16 | 19/11 |
| RF-23 | Nos anexos adicionais do tipo texto, os arquivos enviados pelo botão "Anexos" aparecem listados abaixo do texto, com o nome e o formato. O título do anexo fica no cabeçalho. | A | RN-16 | 30/11 (D1) |
| RF-24 | Os arquivos do Parecer e da Nota Técnica continuam no formulário, na prévia e no PDF depois de recarregar a página. | A | RN-17 | 19/11, 30/11 |

### 4.6 Relatórios e Notas: formulário, arrasto e ordem

| ID | Requisito | Prior. | Regras | Origem |
|---|---|---|---|---|
| RF-25 | O formulário mostra "Informação 01", "Constatação 01" e "Recomendação 01", recomeçando a numeração das recomendações em cada constatação. Nas versões finais, o documento mostra "RECOMENDAÇÃO 01" em vez de "REC 4.1.1". | M | RN-18 | 19/11 |
| RF-26 | Na recomendação, o texto vem antes de Data Limite, Risco, Gerência e Benefício. | B | — | 19/11 |
| RF-27 | Arrastar uma informação para as constatações (ou o contrário) cria um item novo no próprio documento e nunca altera outro documento. | A | RN-19 | 24/11 |
| RF-28 | Ao arrastar para as informações uma constatação com recomendações, o sistema avisa que elas serão excluídas e pede confirmação. | A | RN-20 | 24/11 |
| RF-29 | A ordem das informações, das constatações e das recomendações é gravada nos quatro documentos (RAI-P, RAI-F, NA-P, NA-F). | A | RN-21 | 24/11 |
| RF-30 | Uma recomendação arrastada para outra constatação do mesmo documento fica na posição em que foi solta e mantém todos os dados (e os reportes, nas versões finais). | A | RN-22 | 24/11 |

### 4.7 Nota de Auditoria Final

| ID | Requisito | Prior. | Regras | Origem |
|---|---|---|---|---|
| RF-31 | A NA-F é criada a partir da NA-P do item, com número, ano, textos, informações, constatações, recomendações, anexos e gerências. | A | RN-23, RN-24 | 24/11 |

### 4.8 Prévia em janela separada

| ID | Requisito | Prior. | Regras | Origem |
|---|---|---|---|---|
| RF-32 | O botão "Janela" abre a prévia numa janela separada, que acompanha a digitação sem salvar. Está disponível no RAI/REAI-P e F, NA-P e F, NT, Parecer, OS, CA, SAI, Planejamento, Reunião e Visita Técnica. | M | RN-25 | 18/11, 25/11, 30/11 |
| RF-33 | Na janela: "Prévia paginada" (as páginas exatas do PDF), "Gerar PDF no Servidor", "Imprimir" e "Fechar". Ao fechar, a prévia volta ao formulário. | M | RN-25 | 19/11 |
| RF-34 | Na prévia "Lado a Lado", a folha não é cortada à esquerda. A barra do alto passa para duas linhas em telas menores. | M | — | 25/11 |

### 4.9 Reunião e Visita Técnica

| ID | Requisito | Prior. | Regras | Origem |
|---|---|---|---|---|
| RF-35 | As opções "Reunião" e "Visita Técnica" do menu "Criar Documento" do item abrem uma tela própria, no padrão da OS. | A | RN-26 | 30/11 (D2) |
| RF-36 | Cada registro tem número no ano, data, tipo da reunião (ou local da visita), título e texto do registro, com papéis de trabalho. Um item pode ter várias reuniões e visitas. | A | RN-26, RN-27 | 30/11 |
| RF-37 | Reunião e Visita têm salvamento automático, prévia, janela separada e PDF na folha timbrada, e podem ser excluídas pela lista de documentos do item. | A | RN-27 | 30/11 |

### 4.10 Planejamento

| ID | Requisito | Prior. | Regras | Origem |
|---|---|---|---|---|
| RF-38 | As questões de auditoria mudam de ordem pelas setas ↑ e ↓, sem arrastar com o mouse. | A | RN-28 | 2026.11.1.0.2 (reaplicada) |
| RF-39 | Com uma lista de seleção aberta, clicar na barra de rolagem não prende a questão. Mover uma questão logo depois de digitar não passa o texto para outra questão. | A | RN-28 | 2026.11.1.0.2 |

### 4.11 Outros

| ID | Requisito | Prior. | Regras | Origem |
|---|---|---|---|---|
| RF-40 | A Ordem de Serviço sem item de trabalho vinculado abre normalmente, sem deixar a tela em branco. | M | — | 25/11 |
| RF-41 | A página "Versões do Sisaudin" mostra a 2026.11.2 como versão atual, com as novidades escritas para o usuário. | M | — | 18/11 |

## 5. Requisitos não funcionais

| ID | Requisito | Categoria |
|---|---|---|
| RNF-01 | O PDF de um relatório de cerca de 100 páginas é gerado sem erro de tempo esgotado (referência local: 108 páginas em ~55 s). | Desempenho |
| RNF-02 | Dois pedidos de PDF ao mesmo tempo são atendidos em fila, um após o outro, sem erro. O Chromium do servidor fica aberto entre gerações, numa thread só. | Desempenho, confiabilidade |
| RNF-03 | O nginx aceita o envio do HTML de documentos grandes (`client_max_body_size` de pelo menos 50 MB, sem erro 413). | Capacidade |
| RNF-04 | O servidor tem a fonte Calibri (Windows) ou Carlito (Linux). Sem ela a paginação muda. | Portabilidade |
| RNF-05 | O servidor tem o Chromium do Playwright 1.41 instalado para o usuário que roda o backend. | Implantação |
| RNF-06 | As conversões de dados rodam sozinhas uma vez na subida e ficam registradas em `sisaudin_migracao`. Etapa que falha é tentada de novo na subida seguinte e não deixa dado pela metade. | Confiabilidade |
| RNF-07 | As mudanças de estrutura do banco são só aditivas (1 ou 2 colunas novas, 3 colunas TEXT → LONGTEXT). Nenhuma tabela ou coluna é apagada. | Compatibilidade |
| RNF-08 | Só a leitura de `/uploads/imagens/**` é liberada sem login. O resto de `/uploads` continua protegido. | Segurança |
| RNF-09 | O front chama a API por endereço relativo (`/api`), sem o endereço do servidor escrito no código. | Implantação, segurança |
| RNF-10 | Funciona no Chrome e no Edge atuais. A janela separada exige permitir pop-ups para o endereço do Sisaudin. | Compatibilidade |
| RNF-11 | Antes da implantação, backup do banco e da pasta `uploads`. A volta para a versão anterior exige restaurar o banco se havia imagens em base64. | Recuperação |
| RNF-12 | O texto copiado do PDF é igual ao do documento, sem ligaduras tipográficas que somem letras ("ti"). | Usabilidade |

## 6. Restrições e premissas

- Backend e front vão juntos para o servidor (JAR + `dist`), com o mesmo commit aprovado na homologação.
- O `application.properties` externo do servidor precisa de `ddl-auto=update` e `app.seeder.enabled=false`.
- O usuário do banco precisa de permissão de `ALTER`.
- Ninguém pode estar editando documentos durante a troca de versão.
- No primeiro acesso, os usuários precisam apertar Ctrl+F5.
- Este repositório é uma cópia de teste. É preciso confirmar de que código saem os artefatos (seção 0 do checklist).

## 7. Critérios de aceite da versão

1. Todos os casos de `CASOS-TESTE-2026.11.2.md` marcados como obrigatórios estão aprovados na homologação, com o mesmo commit que vai para produção.
2. Na subida da homologação, zero erros de DDL e as duas etapas `[ImagensDocumentoMigration]` concluídas, sem imagem em base64 restante (ou com as restantes listadas e aceitas).
3. A contagem de linhas das tabelas principais é igual antes e depois da subida.
4. As saídas de `verificar-itens-sobrescritos.sql` e `verificar-nota-final.sql` foram entregues à área.

## 8. Rastreabilidade (resumo)

| Requisitos | Casos de teste |
|---|---|
| RF-01 a RF-12 | PDF-01 a PDF-06, PDF-09, CMP-01 a CMP-05 |
| RF-13 a RF-18 | PDF-07, PDF-08, PDF-11, PDF-12 |
| RF-19, RF-20 | PDF-17, PDF-18, CMP-09 |
| RF-21 a RF-24 | PDF-14 a PDF-16 |
| RF-25 a RF-30 | PDF-13, ARR-01 a ARR-04 |
| RF-31 | ROT-02 |
| RF-32 a RF-34 | PDF-10, CMP-06, CMP-07 |
| RF-35 a RF-37 | REG-01, EXC-05 |
| RF-38, RF-39 | PLA-15 |
| RF-40, RF-41 | CMP-08, CMP-10 |
| RNF-01 a RNF-03 | CMP-04, CMP-05 |
| RNF-06 a RNF-08, RNF-11 | Checklist de implantação, seções 1, 4, 5 e 6 |
