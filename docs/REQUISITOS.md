# Requisitos do Sistema — Sisaudin (Base Viva)

| Campo | Valor |
|---|---|
| **Versão consolidada** | `2026.11.2.0.4` |
| **Última auditoria** | `16/12/2026` (ramo `main`, commit `1b00f62`) |
| **Relatório de verificação** | `docs/auditorias/verificacao-regras-2026-12-16.md` |
| **Documentos relacionados** | `docs/REGRAS-NEGOCIO.md`, `docs/alteracoes-2026-10-27/TESTES-SISTEMA.html`, `frontend/cypress/e2e/sisaudin-testes-sistema.cy.js`, `docs/HISTORICO-ENTREGAS.md` |

---

## 1. Requisitos Funcionais (RF)

### 1.1 PDF oficial, folha timbrada, paginação e assinaturas

| ID | Requisito | Prior. | Regras | Situação | Origem |
|---|---|---|---|---|---|
| **RF-01** | O botão "Gerar PDF no Servidor" gera o documento oficial a partir da mesma prévia da tela. | A | `RN-PDF-01` | `PARCIAL` *(legada `Nota.jsx` à parte; `MatrizAchados`/`RBC` sem botão)* | 18/11 |
| **RF-02** | O PDF sai na folha timbrada do GHC (logotipo centralizado no alto e faixa `www.ghc.com.br` no pé) em todas as páginas, exceto a capa. | A | `RN-PDF-02`, `RN-PDF-03` | `IMPLEMENTADA` | 18/11, 10/12 |
| **RF-03** | Rodapé com `"Página X de Y"` à direita a partir do sumário e `"Versão Preliminar"` à esquerda somente em NA-P, RAI-P e REAI-P. | A | `RN-PDF-04` | `IMPLEMENTADA` | 18/11 |
| **RF-04** | Sumário do PDF com página real de cada título (ligado por `#id`); `"–"` na tela. | A | `RN-PDF-05` | `IMPLEMENTADA` | 18/11 |
| **RF-05** | Tamanhos de letra iguais no editor, prévia e PDF (texto 12, títulos 14, tabela 10, título fig./tab. 12, Fonte: 8, nota rodapé 10). | A | `RN-PDF-06` | `IMPLEMENTADA` *(exceto `Nota.jsx` legada)* | 18/11, 19/11 |
| **RF-06** | Margens do PDF: 30 mm topo, 26 mm base (55 mm com notas de rodapé) e 15 mm laterais. | A | `RN-PDF-07` | `IMPLEMENTADA` | 18/11, 26/11 |
| **RF-07** | Quebras automáticas evitando título órfão e corte de linhas de tabela, figuras, quadros do Plano de Ação, recomendações, assinaturas e citações. | M | `RN-PDF-08`, `RN85` | `IMPLEMENTADA` | 18/11, 10–11/12 |
| **RF-08** | Notas de rodapé no pé da página da chamada, sem cobrir o rodapé da folha timbrada. | M | `RN-PDF-07` | `IMPLEMENTADA` | 18/11 |
| **RF-09** | Palavras longas sem espaço quebram dentro da margem na prévia e no PDF (inclusive Anexo A e Planejamento VI/VII). | A | — | `IMPLEMENTADA` | 25/11, 02/12 |
| **RF-10** | Capa do RAI/REAI Final igual à do Preliminar; CA com as mesmas margens dos demais documentos. | M | — | `IMPLEMENTADA` | 25/11 |
| **RF-11** | Remoção dos antigos botões "Visualizar PDF" e "Baixar PDF" baseados em `html2pdf` (imagem). | M | `RN-PDF-01` | `IMPLEMENTADA` | 18/11 |
| **RF-12** | Arquivo baixado com o nome do documento (ex.: `NA 05_2025.pdf`). | B | — | `IMPLEMENTADA` | 18/11 |
| **RF-42** | Plano de Ação (RAI/REAI, NA-P/NA-F) e Matriz de Planejamento gerados em **paisagem** no PDF, com logotipo centralizado e sem páginas em branco (`.page` em `display: block` na impressão). | A | `RN85` | `IMPLEMENTADA` | 10–11/12 |
| **RF-43** | Bloco de assinaturas com 2,5 cm (`95px`) acima de cada linha para carimbo digital **gov.br**; Supervisor Técnico assina ao lado do Gerente no bloco de aprovação (uma vez como Gerente se mesma pessoa). | A | `RN84`, `RN85` | `IMPLEMENTADA` | 10–14/12 |

### 1.2 Espaçamento, ABNT, Editor e Imagens

| ID | Requisito | Prior. | Regras | Situação | Origem |
|---|---|---|---|---|---|
| **RF-13** | Espaço simples entre linhas e 1,5em entre parágrafos (editor, prévia e PDF), preservando linhas em branco digitadas (`<p><br></p>`). | A | `RN-PDF-09` | `IMPLEMENTADA` | 19/11, 02/12 |
| **RF-14** | Texto justificado; recuo de 1,25 cm opcional via botão no editor (parágrafo a parágrafo); citação longa com recuo de 4 cm, letra 10 e espaço simples. | A | `RN-PDF-09` | `IMPLEMENTADA` | 19/11, 02/12 |
| **RF-15** | Títulos numerados sem ponto depois do número (`1 INTRODUÇÃO`, `2.1 OBJETIVO DA AUDITORIA`) no corpo e no sumário. | A | `RN-PDF-09` | `IMPLEMENTADA` *(exceto `Nota.jsx`)* | 19/11 |
| **RF-16** | Botão "Título/Fonte Tab." inclui título acima e fonte abaixo da tabela (vazio remove). | M | `RN-PDF-06` | `IMPLEMENTADA` | 18/11 |
| **RF-17** | Botão "Quebra Pág." mostra linha tracejada na tela e força página nova no PDF (sem exibir a linha). | M | `RN-PDF-08` | `IMPLEMENTADA` | 18/11, 30/11 |
| **RF-18** | Enter cria parágrafo normalizado (`normalizarParagrafos`), sem `<p>` aninhado, mantendo editor e prévia idênticos. | M | `RN-PDF-09` | `IMPLEMENTADA` | 19/11, 02/12 |
| **RF-19** | Imagens coladas/arrastadas vão para `uploads/imagens/{sha256}.{ext}` com redução de até 30% se > 1600 px; redimensionamento proporcional e remoção por lixeira/Delete. | A | `RN81` | `IMPLEMENTADA` *(ressalva validação `webp`)* | 19/11, 02/12 |
| **RF-20** | Migração automática na subida das imagens base64 legadas para arquivos sem perda. | A | `RN-IMG-03` | `IMPLEMENTADA` | 19/11 |

### 1.3 Papéis de trabalho e anexos

| ID | Requisito | Prior. | Regras | Situação | Origem |
|---|---|---|---|---|---|
| **RF-21** | Arquivos dos campos de texto chamados "papéis de trabalho" (`+ Papel de trabalho`) e omitidos do PDF. | A | `RN-ANX-01` | `IMPLEMENTADA` | 19/11 |
| **RF-22** | Anexos adicionais tipo arquivo exibem imagens inteiras e listam PDF/Word/Excel (nome e formato). | A | `RN-ANX-02` | `IMPLEMENTADA` *(emoji `📄` residual no bloco inline)* | 19/11 |
| **RF-23** | Anexos adicionais tipo texto exibem título no cabeçalho, texto e lista de arquivos abaixo (`ListaArquivosAnexo`). | A | `RN-ANX-02` | `IMPLEMENTADA` | 30/11 |
| **RF-24** | Arquivos do Parecer e da Nota Técnica persistem após recarregar a página (alinhamento de `anexo_documento.documento`). | A | `RN-ANX-02` | `IMPLEMENTADA` | 19/11, 30/11 |

### 1.4 Relatórios, Notas, Textos Padrão, Arrasto e Salvamento

| ID | Requisito | Prior. | Regras | Situação | Origem |
|---|---|---|---|---|---|
| **RF-25** | Formulário exibe `Informação 01`, `Constatação 01`, `Recomendação 01` (reiniciando por constatação); finais exibem `RECOMENDAÇÃO 01` e `CONSTATAÇÃO 01: título` no Plano de Ação. | M | `RN-DOC-03` | `IMPLEMENTADA` | 19/11, 10/12 |
| **RF-26** | Na recomendação, o campo de texto vem acima de Data Limite, Risco, Gerência e Benefício. | B | — | `IMPLEMENTADA` | 19/11 |
| **RF-27** | Arrastar informação ↔ constatação cria item novo no próprio documento e nunca altera outro documento. | A | `RN78` | `IMPLEMENTADA` | 24/11 |
| **RF-28** | Arrastar constatação com recomendações para informações exibe confirmação explícita antes de excluí-las. | A | `RN-DOC-02` | `IMPLEMENTADA` | 24/11 |
| **RF-29** | Ordem de informações, constatações e recomendações gravada nos 4 documentos (`RAI-P`, `RAI-F`, `NA-P`, `NA-F`). | A | `RN-DOC-03` | `IMPLEMENTADA` | 24/11 |
| **RF-30** | Recomendação movida entre constatações mantém posição, dados e reportes (gravada como cópia com novo `id` desde 10/12 por causa de `orphanRemoval`). | A | `RN-DOC-04` | `PARCIAL` *(bug `B8`: reportes filhos perdem `serverId` e recriam no auto-save dos finais)* | 24/11, 10/12 |
| **RF-31** | NA-F criada a partir da NA-P do item (número, ano, textos, itens, anexos e gerências); nunca do RAI-P. | A | `RN74` | `IMPLEMENTADA` | 24/11 |
| **RF-44** | Textos padrão do modelo Word gravados na criação do RAI/REAI (preenchendo dados do item e do 1º Planejamento; reportes padrão no RAI-F). | A | `RN82` | `IMPLEMENTADA` *(2 divergências menores em 2.6 e 2.7)* | 09/12 |
| **RF-45** | Destaque visual de `[marcadores]` pendentes na prévia e no PDF do RAI/REAI + confirmação antes de gerar PDF oficial. | A | `RN83` | `IMPLEMENTADA` | 09/12 |
| **RF-46** | Salvamento confiável de NA-P/NA-F/RAI-P/RAI-F: reconciliação em `serverId` (`idsDocumento.js`), aviso `"Erro ao salvar"` em falhas e migração `NotaPreliminarRecomendacaoMigration`. | A | `RN86`, `RN87` | `IMPLEMENTADA` | 10–14/12 |

### 1.5 Janela separada, Reunião/Visita, Planejamento, Item de Trabalho e Versões

| ID | Requisito | Prior. | Regras | Situação | Origem |
|---|---|---|---|---|---|
| **RF-32** | Botão "Janela" abre prévia ao vivo em janela separada nas 12 telas oficiais. | M | `RN-JAN-01` | `IMPLEMENTADA` | 18/11, 25/11, 30/11 |
| **RF-33** | Janela separada oferece "Prévia paginada", "Voltar à prévia ao vivo", "Gerar PDF no Servidor", "Imprimir" e "Fechar". | M | `RN-JAN-01` | `IMPLEMENTADA` | 19/11 |
| **RF-34** | Prévia "Lado a Lado" não corta a folha à esquerda (`safe center`) e barra superior quebra em duas linhas em telas menores. | M | — | `IMPLEMENTADA` | 25/11 |
| **RF-35** | Menu "Criar Documento" abre telas próprias para Reunião (`/reuniao`) e Visita Técnica (`/visita`). | A | `RN75` | `IMPLEMENTADA` | 30/11 |
| **RF-36** | Reunião e Visita têm numeração anual própria, múltiplos registros por item e papéis de trabalho por id. | A | `RN75` | `IMPLEMENTADA` | 30/11 |
| **RF-37** | Reunião e Visita têm auto-save, prévia, janela separada, PDF timbrado e exclusão pela lista do item. | A | `RN75` | `IMPLEMENTADA` | 30/11 |
| **RF-38** | Questões do Planejamento mudam de ordem pelas setas `↑` `↓`, sem arrasto. | A | `RN-PLA-ORD` | `IMPLEMENTADA` | 2026.11.1.0.2 |
| **RF-39** | Rolar listas abertas no Planejamento não trava a página nem troca texto de questão recém-criada. | A | `RN-PLA-ORD` | `IMPLEMENTADA` | 2026.11.1.0.2 |
| **RF-40** | Ordem de Serviço sem item vinculado abre normalmente sem quebrar a tela. | M | — | `IMPLEMENTADA` | 25/11 |
| **RF-41** | Página "Versões do Sisaudin" mostra a versão mais recente como "Atual" com histórico atualizado (`2026.11.2.0.4` em 16/12/2026). | M | — | `IMPLEMENTADA` *(atualizar referência antiga de 2026.11.2)* | 18/11–14/12 |
| **RF-47** | Paginação (`Anterior`/`Próxima`) da lista de Itens de Trabalho funciona normalmente após voltar de um documento. | A | `RN88` | `IMPLEMENTADA` | 04/12 |
| **RF-48** | Na tela de Item de Trabalho, "Supervisor" exibido como "Gerente" e campos Gerente / Supervisor Técnico aceitam opção `(em branco)` gravando nulo. | M | `RN84` | `IMPLEMENTADA` *(rótulo residual em outras telas)* | 11/12 |

---

## 2. Requisitos Não Funcionais (RNF)

| ID | Requisito | Categoria | Situação | Evidência / Observação |
|---|---|---|---|---|
| **RNF-01** | PDF de relatório grande (~100 páginas) gera sem timeout (timeout backend de 5 min por renderização). | Desempenho | `PARCIAL` *(código ok; tempo real depende de execução)* | `PdfGeneratorService.java:284` |
| **RNF-02** | Pedidos simultâneos de PDF atendidos em fila (single-thread) com Chromium reutilizado e retry automático. | Confiabilidade | `IMPLEMENTADA` | `PdfGeneratorService.java:242-291` |
| **RNF-03** | Upload/envio de HTML de até 50 MB sem erro HTTP 413 (Spring + nginx). | Capacidade | `PARCIAL` *(Spring 50 MB ok; nginx depende do servidor)* | `application.properties:46-50` |
| **RNF-04** | Fonte Calibri (Windows) ou Carlito (Linux) para fidelidade de paginação. | Portabilidade | `PARCIAL` *(busca no código ok; depende da fonte no SO)* | `PdfGeneratorService.java:429-447`; `documento.css:64` |
| **RNF-05** | Chromium do Playwright 1.41 instalado para o usuário do backend. | Implantação | `PARCIAL` *(dependência no `pom.xml` ok; binário no SO)* | `backend/pom.xml:126-130` |
| **RNF-06** | Migrações rodam uma vez na subida com registro em `sisaudin_migracao`, sem deixar dado pela metade. | Confiabilidade | `PARCIAL` | `PlanejamentoMatrizMigration` e `NotaPreliminarRecomendacaoMigration` ok; `ImagensDocumentoMigration` sem transação atômica; `RelatorioEspecialMigration` não usa `sisaudin_migracao`. |
| **RNF-07** | Mudanças de banco estritamente aditivas/compatíveis (sem apagar colunas/tabelas). | Compatibilidade | `IMPLEMENTADA` | `ImagensDocumentoMigration`, `NotaPreliminarRecomendacaoMigration` |
| **RNF-08** | Em `/uploads`, apenas `GET /uploads/imagens/**` liberado sem login. | Segurança | `IMPLEMENTADA` *(mas `/api/**` segue aberto — `S1`)* | `SecurityConfig.java:54-64` |
| **RNF-09** | Front chama API por endereço relativo `/api` sem URL fixa de produção no código. | Implantação / Segurança | `PARCIAL` | `axiosInstance.js` + `.env.nginx` ok, mas restam **6 constantes mortas** com `https://sisaudin.ghc.com.br/api/...` nos arquivos `*Api.js`. |
| **RNF-10** | Compatível com Chrome e Edge atuais; alerta de pop-up bloqueado na janela separada. | Compatibilidade | `IMPLEMENTADA` | `JanelaDocumento.jsx:14-34` |
| **RNF-11** | Backup obrigatório de banco e `uploads` antes de subidas com migração de imagens; rollback exige restaurar banco. | Recuperação | `OPERACIONAL` | `CHECKLIST-2026.11.2.html` |
| **RNF-12** | Texto copiado do PDF sem quebra de ligaduras tipográficas (`font-variant-ligatures: none`). | Usabilidade | `IMPLEMENTADA` | `documento.css:21-24` |

---

## 3. Escopo Pendente / Planos Não Aplicados

1. **Segurança da API (`S1`, `S2`, `B2`, `RN17`, `RN19–RN21`, `RN76`, `RN79`)** — `docs/seguranca/PASSO-A-PASSO-SEGURANCA.md`.
2. **Papéis de trabalho por ID (modelo normalizado)** — `docs/alteracoes-2026-11-24/PLANO-ANEXOS-POR-ID.md`.
3. **Workflow de Revisão/Aprovação, Status e Justificativas de Fluxo (`B1`, `B10`, `RN37–RN45`, `RN53–RN64`)** — correção do `DocumentoStatusService`, alinhamento de DTO no `DocumentLifecyclePanel` e persistência real de `JustificativaFluxo`.
4. **Módulos não implementados** — RAINT (`RN06`), capacidade/cobertura PAINT (`RN07–RN12`), fase/painel de Monitoramento (`RN22`, `RN33`), Auditoria Contínua (`RN34`), integrações Power BI / Workflow / IA (`RN65–RN67`).

---

## 4. Rastreabilidade (Testes Manuais e Cypress)

- **Roteiro manual:** `docs/alteracoes-2026-10-27/TESTES-SISTEMA.html` (`PRE`, `ACE`, `REL`, `ANT`, `SAV`, `ROT`, `NOT`, `PLA`, `MAT`, `PAR`, `PDF`, `ARR`, `REG`, `EXC`).
- **Automação E2E:** `frontend/cypress/e2e/sisaudin-testes-sistema.cy.js`.
- **Lacunas de cobertura de testes a adicionar na próxima rodada:** casos automatizados para `RF-42` (PDF paisagem), `RF-43` (assinaturas gov.br + Gerente/Supervisor Técnico), `RF-44/RF-45` (textos padrão + `[marcadores]` no RAI/REAI), `RF-46` (salvamento NA-P/NA-F e `serverId`) e `RF-47` (paginação após voltar de documento).
