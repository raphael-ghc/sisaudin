# Verificação das regras de negócio — versão atual (08/12/2026)

## Como foi feita

- Só leitura do código em `main` (último commit `d768b78`, 04/12/2026). O sistema **não foi executado**: o backend não estava no ar, e subi-lo roda `ddl-auto=update` e as conversões de subida no banco local. Nenhum arquivo de código foi alterado.
- O que está abaixo vem da leitura do código. Onde o comportamento foi deduzido, sem teste, a observação diz isso.
- **Comparação com 06/10:** o repositório começa em `aa861f0`/`a023f13` (08/10/2026). "Mudou" quer dizer alterado depois desse commit. Mudanças entre 06/10 e 08/10 não aparecem no git. Sem marca = arquivo igual ao de 08/10.
- Caminhos: `B:` = `backend/src/main/java/sisaudin/`, `F:` = `frontend/src/`. `FDS` = `B:service/cadastroBasico/FluxoDocumentoService.java`, `DSS` = `B:service/cadastroBasico/DocumentoStatusService.java`, `DNS` = `B:service/cadastroBasico/DocumentoNumeroService.java`, `DWM` = `F:components/DocumentWorkflowModal.jsx`, `DLP` = `F:components/DocumentLifecyclePanel.jsx`.

## 1. Regras da lista

### A. PAINT/RAINT

| ID | Situação | Backend (arquivo:linha) | Frontend (arquivo:linha) | Garantida no backend? | Observação |
|---|---|---|---|---|---|
| RN01 | PARCIAL | `B:model/cadastroBasico/ItemTrabalho.java:63-64,77-79` (`anoReferencia` texto, `numeroReferencia`, `tipoItem`) | `F:pages/ItemTrabalho.jsx:96-98` | Não | Não há entidade PAINT; o vínculo é por campos soltos do item (ano em texto livre). |
| RN02 | NÃO ENCONTRADA | — | (`F:components/Status.jsx:36-58` pede justificativa para Suspender/Cancelar, mas só em documentos e só na memória da tela) | — | Nada sobre item do PAINT não cumprido no ano. |
| RN03 | IMPLEMENTADA | `DNS:52-58` (nome do cadastro Tipo de Item contém "PAINT" ou "EXTRA") | `F:pages/ItemTrabalho.jsx` (campo Tipo de Item) | Sim | Depende do texto do nome no cadastro `tipo_item`. |
| RN04 | IMPLEMENTADA | `DNS:52-80`; `B:service/cadastroBasico/RelatorioPreliminarService.java:84-91`; `RelatorioFinalService.java:76-96`; `FDS:155-185` | `F:components/CriarDocumentoDropdown.jsx:62,66` | Sim, com uma brecha | **Mudou (08–09/10, `7cd2305`, `8ffca6f`).** Brecha: `POST /api/relatorios-preliminar?especial=` cria sem item e o tipo vem do parâmetro (`RelatorioPreliminarService.java:167-177`); a validação só vem ao vincular (`:187-193`). |
| RN06 | NÃO ENCONTRADA | — | — | — | Nenhum endpoint, tela ou exportação para o RAINT. |
| RN07–RN12 | NÃO ENCONTRADA | Só `horasPrevistas` e `nivelRisco` no item (`ItemTrabalho.java:75,93-95`) | — | — | Não há capacidade anual, carga mensal, risco × horas, cobertura nem remanescentes. A sigla é digitada à mão e é obrigatória (`F:pages/ItemTrabalho.jsx:272-273`). |

### B. Item de trabalho, pessoas e acesso

| ID | Situação | Backend | Frontend | Garantida no backend? | Observação |
|---|---|---|---|---|---|
| RN13 | IMPLEMENTADA | `ItemTrabalho.java:55-59` (`unique`); `B:service/cadastroBasico/ItemTrabalhoService.java:60-62,76-78,115` (maiúsculas) | `F:pages/ItemTrabalho.jsx:272-273` (obrigatórios) | Sim | A tela não converte para maiúsculas; o serviço converte. Nome repetido volta como erro genérico do banco. |
| RN14 | PARCIAL | `ItemTrabalho.java:97-114,171-176`; `ItemTrabalhoService.java:92-98` | `F:pages/ItemTrabalho.jsx` (sem campo de gerências) | Parcial | Responsável, supervisor, supervisor técnico e equipe são gravados. As **gerências do item** existem na entidade, mas não aparecem na tela e o PUT/PATCH não as copia (`ItemTrabalhoService.java:71-144`). |
| RN15 | PARCIAL | `ItemTrabalhoService.java:171-232` (histórico em `historico_status_documento`, tipo `ITEM_TRABALHO`); trava em `:206-208` | `F:pages/ItemTrabalho.jsx:122-123,665-669` | Não | O histórico funciona. A trava de "Aprovado" só vale na rota `/transitar`: o PUT/PATCH do item grava `status` direto do corpo (`ItemTrabalhoService.java:79,116`). Usuário anônimo conta como gestor (S2). |
| RN16 | DIVERGENTE | `B:service/cadastroBasico/GerenciaService.java:196-215` (tira a chefia antiga); `PessoaService.java:94,121-135` | `F:pages/Pessoa.jsx:276,734-739` | Não | Pela tela de Gerência, uma pessoa fica gerente de uma só gerência. A validação "a gerência já tem gerente" é calculada e descartada (B5). O "É gerente" da tela de Pessoa **não tem efeito**: `isGerente` é calculado (`B:model/cadastroBasico/Pessoa.java:68-71`), não tem setter, e o Jackson descarta o campo (deduzido da leitura). A tela de Gerência não tem campo de gerente. |
| RN17 | IMPLEMENTADA | `B:service/AuthService.java:44-47`; `B:security/userdetails/CustomUserDetailsService.java:19-21`; `CustomUserDetails.java:48-50` | `F:pages/Login.jsx:31` | Sim | O status deve ser exatamente `ACTIVE` (a tela usa esse valor: `F:pages/Pessoa.jsx:77`). Não verifiquei se um token já emitido para um usuário inativado continua válido (`B:security/jwt/JwtFilter.java:51`). |
| RN18 | IMPLEMENTADA | `PessoaService.java:110-113,194-196,244-246`; `B:listeners/EmailNotificationListener.java` | `F:pages/Pessoa.jsx:258-265` (confirmação antes de enviar) | Sim | Também é enviado quando uma pessoa existente passa a ser usuário. |
| RN19 | DIVERGENTE | `B:controller/cadastroBasico/generico/BaseController.java:32-75` (`hasRole('ADMIN')`); papéis em `Pessoa.java:73-75` | `F:App.jsx:145-176` (Unidade/Gerência/Pessoa só SISTEMA/GESTOR); `F:App.jsx:563-570` (`/:entidade` sem papel); `F:components/Sidebar.jsx:206` | Não | O papel `ADMIN` não existe: **ninguém** consegue criar, alterar, excluir ou ler por id os cadastros genéricos (Tipo de Item, Macroprocesso, Origem, Tipos etc.) pela API. Só a listagem é livre. Pessoa, Gerência e Unidade não têm `@PreAuthorize` (comentado). |
| RN20 | PARCIAL | `B:security/config/SecurityConfig.java:55` (`/api/**` em `permitAll`) | `F:routes/PrivateRoute.jsx:12-16`; `F:components/Sidebar.jsx:186-206`; telas com `isReadOnly` (ex. `F:pages/RelatorioPreliminar.jsx:470-490`) | **Não** | A API não exige autenticação. Os perfis só valem na interface. O único `@PreAuthorize` ativo é o de B2. |
| RN21 | PARCIAL | — | `F:pages/RelatorioPreliminar.jsx:471,490` e equivalentes (Nota, NA-P/F, NT, Parecer, OS, SAI, RBC, `RegistroSimples.jsx:145`) | Não | O Visitante vê tudo e só tem as telas em leitura. Não existe função de "responder". |

### C. Fases e documentos

| ID | Situação | Backend | Frontend | Garantida no backend? | Observação |
|---|---|---|---|---|---|
| RN22 | PARCIAL | `ItemTrabalho.java:202-220` | `F:pages/ItemTrabalhoList.jsx:221,271` (filtro por fase) | Sim (cálculo) | Só há PLANEJAMENTO, EXECUÇÃO e RELATÓRIO. **Não há Monitoramento.** |
| RN23 | PARCIAL | `ItemTrabalho.java:202-220`; `temStatusAprovado` sem uso em `:222-225` | — | Sim | Só considera a **existência** dos documentos, não o status. A Matriz põe o item em Execução; qualquer relatório, nota, NT, Parecer ou RBC põe em Relatório. |
| RN24 | IMPLEMENTADA | `B:model/cadastroBasico/QuestaoPlanejamento.java:37-83`; `PlanejamentoService.java:115-124` | `F:pages/Planejamento.jsx:1952`; `F:components/CadastroQuestaoModal.jsx` | Sim | **Mudou (06/11, `f692647`)**: gerências, técnicas e riscos ligados aos cadastros; várias gerências por questão. |
| RN25 | DIVERGENTE | `B:service/cadastroBasico/MatrizAchadosService.java:66-111` | `F:pages/MatrizAchados.jsx:157` | Sim | A Matriz herda as questões. **Incluir ou alterar questões só pelo Planejamento**: a Matriz só grava fatos e evidências, e salvar o Planejamento sincroniza a Matriz. **Mudou (06/11).** |
| RN26 | IMPLEMENTADA | `FDS:108-115` (sempre habilitada) | `F:components/CriarDocumentoDropdown.jsx:127-173` | Não se aplica (não há bloqueio) | Sempre passa pelo modal B1 (escolha de gerência e aviso de CA). |
| RN27 | PARCIAL | `FDS:117-142,222-249`; `RelatorioFinalService.java:76-85`; `NotaFinalService.java:58-80` | `DWM:117-119` | Não | NT e Parecer têm documento único (sem par preliminar/final). O preliminar **não é obrigatório**: RAI-F e NA-F podem ser criados sem RAI-P/NA-P, com justificativa no front, e a API cria sem preliminar. |
| RN28 | PARCIAL | Resumo 4C: `B:model/cadastroBasico/RelatorioPreliminarConstatacao.java:48-59`, `NotaPreliminarConstatacao.java:48-59`, cópia para o final em `RelatorioFinalService.java:132-135`. Plano de Ação: entidades `PlanoAcaoPreliminar`/`PlanoAcaoFinal`, opções retiradas em `FDS:251,290-291` | `F:pages/RelatorioPreliminar.jsx:252,294` (resumos) | Parcial | O resumo dos 4Cs (fato, critério, causa, impacto) existe no RAI e na NA. O **Plano de Ação como documento foi retirado do menu**; as recomendações têm prazo, gerência e risco (`RelatorioFinalRecomendacao.java:37-45`). Os repositórios do Plano de Ação ainda usam `findByItemTrabalhoId`, que quebra (backend/CLAUDE.md). |
| RN30 | IMPLEMENTADA | `B:model/cadastroBasico/ReuniaoBuscaConjunta.java`, `ReuniaoConstatacao.java`, `ReuniaoRecomendacao.java`, `ReuniaoBuscaConjuntaAgendamento.java`; `FDS:199-210`; série RBC em `DNS:44` | `F:pages/ReuniaoBuscaConjunta.jsx` | Parcial | O documento se chama "Resultado de Reunião de Busca Conjunta". Antes de RAI-P/NA-P/NT/Parecer pede justificativa, mas o modal confere a Matriz de Achados (ver RN45). |
| RN31 | NÃO ENCONTRADA | `RelatorioFinalService` copia e regrava constatações (via `MesclaItensDocumento`) | `F:pages/RelatorioFinal.jsx:2013-2024` | Não | No final, as constatações ficam tão editáveis quanto as recomendações. O título da constatação nem obedece ao `isReadOnly`. |
| RN33 | PARCIAL | `B:model/cadastroBasico/RelatorioFinalRecomendacaoReporte.java:29-38`, `NotaFinalRecomendacaoReporte.java` | `F:pages/RelatorioFinal.jsx:1384-1413` (adicionar/alterar reporte) | Parcial | Existem reportes por recomendação (da auditada ou da auditoria, com data, gerência, responsável e texto) dentro do RAI-F/NA-F. Não há fase, painel nem controle de prazo de monitoramento. |
| RN34 | NÃO ENCONTRADA | Só a semente "Auditoria Contínua" em Tipo de Serviço (`B:config/TipoServicoSeeder.java:32`) | — | — | — |
| RN35 | IMPLEMENTADA | `B:service/cadastroBasico/ComunicacaoService.java:25-31,55,73` (`ORIENTACOES_PADRAO`) | `F:pages/Comunicacao.jsx` (edita `orientacoesGerais`) | Sim | O texto cita a IN CGU/SFC 03/2017. A OS tem texto padrão próprio (`OrdemServicoService.java:32`). |

### D. Validação de fluxo

| ID | Situação | Backend | Frontend | Garantida no backend? | Observação |
|---|---|---|---|---|---|
| RN36 | PARCIAL | `FDS:98-249` (define `modalVerificacao`) | `DWM:116-149`; `F:components/CriarDocumentoDropdown.jsx:77-89` | **Não** | O aviso não bloqueia. Quem chama a API cria o documento sem aviso nem justificativa. |
| RN37 | PARCIAL (na prática, não grava) | `B:controller/cadastroBasico/JustificativaFluxoController.java` (POST), `JustificativaFluxoService.java:21-27`; entidade com `dataHora`, `usuario`, `documentoSolicitado`, `causa`, `gerencias`, `justificativa` | `DWM:154` | Não | **O front nunca chama `POST /api/justificativas-fluxo`.** A justificativa só vai na URL (`justificativaFluxo=`), e nenhuma tela a lê. Nada é gravado. |
| RN38 | NÃO ENCONTRADA | `GET /api/justificativas-fluxo/item/{id}` sem chamador | `DLP:352-418` (mostra só o histórico de status) | — | — |
| RN39 | PARCIAL | `FDS:88-96`; `OrdemServicoService.java:79-85` (devolve a OS que já existe) | `F:components/CriarDocumentoDropdown.jsx:132` (opção desabilitada) | Parcial | Uma segunda OS entra por `POST` vazio + `PATCH ?itemTrabalhoId=` (`OrdemServicoService.java:67-77,102-108`), sem checagem. |
| RN40 | DIVERGENTE | `FDS:104` (modal B1 só quando não há OS) | `DWM:121-124,236-257` | Não | O modal nunca fala de OS: pede a gerência e exige justificativa se essa gerência ainda não tem CA. A mensagem não corresponde à regra. |
| RN41 | PARCIAL | `FDS:117-142,163` (desabilita no menu) | `F:components/CriarDocumentoDropdown.jsx:132` | **Não** | `RelatorioPreliminarService.java:55-61`, `NotaPreliminarService.java:42`, `NotaTecnicaService.java:36` e `ParecerService.java:36` criam sem conferir os outros três tipos. |
| RN42 | PARCIAL | `FDS:144-153,187-197` | Menu | Não | O menu desabilita Planejamento e Matriz quando há NA-P, NT ou Parecer. `PlanejamentoService.save` não confere isso, nem se já há Planejamento no item. |
| RN43 | DIVERGENTE | `FDS:187-197`; `MatrizAchadosService.java:71-73` (400) | Menu (opção desabilitada) | **Sim** | **Mudou (06/11, `f692647`)**: Matriz sem Planejamento é **bloqueada**, não pede mais justificativa (decisão da área). |
| RN44 | PARCIAL | `FDS:165` (B1_E_B3) | `DWM:117-124` | Não | Pede justificativa sem Matriz de Achados ou sem CA para a gerência escolhida. **Falta de OS sozinha não pede justificativa**: o modal não confere OS. |
| RN45 | DIVERGENTE | `FDS:212-249` (`podeRelatorioFinal` = RBC e RAI-P; `podeNotaFinal` = RBC e NA-P) | `DWM:117-119,213-233` | Não | O backend calcula certo, mas manda o código `B3_PLANEJAMENTO_OBRIGATORIO`, e o modal confere a **Matriz de Achados**. Um RAI-F sem RBC num item com Matriz não pede justificativa. Uma NA-F sempre pede, com mensagem sobre a Matriz. |
| RN46 | IMPLEMENTADA | `FDS:67-82`; números em `ReuniaoService.java:41-49`, `VisitaService.java:41-48` | `F:App.jsx:545-548` | Não se aplica | **Mudou (30/11, `72aa0a4`)**: telas próprias de Reunião e Visita Técnica. |
| RN47 | IMPLEMENTADA | `FDS:44-63` (`possuiComunicacao` por gerência) | `DWM:236-257` | Só a informação | A lista traz **todas** as gerências do sistema, não só as do item. O campo se chama `gerenciasItem`, mas vem de `findAll()`. |
| Obs. | — | `FDS` | — | **Não** | **A API não impede um segundo documento do mesmo tipo.** As rotas `GET /item/{id}` devolvem o que já existe, mas `POST` vazio + `PATCH ?itemTrabalhoId=` cria outro, e o Planejamento aceita outro POST. Com dois documentos, as consultas com `Optional` quebram (B7), como no IT-81 do banco local. |

### E. Numeração

| ID | Situação | Backend | Frontend | Garantida no backend? | Observação |
|---|---|---|---|---|---|
| RN48 | IMPLEMENTADA | `DNS:34-46,214-256` (OS, CA, SAI, PLANEJAMENTO, RAI, REAI, NA, NT, PARECER, RBC, PA) | `F:components/DuplicateNumberModal.jsx`, usado em 11 telas | Sim (no cálculo) | **Mudou (08–09/10)**: série REAI separada. Reunião e Visita têm séries próprias (RN46). PA está sem uso. Efeito colateral: `getNextAvailableNumber` devolve o número já usado no mesmo item para **qualquer** série (`DNS:123-128`). |
| RN49 | IMPLEMENTADA | `DNS:120-131`; `RelatorioFinalService.java:93-96`; `NotaFinalService.java:58-80` | — | Sim | **Mudou (24/11, NA-F criada da NA-P com número e ano).** |
| RN50 | PARCIAL | `DNS:38,230-233`; `PlanejamentoService.java:107-110` | — | Parcial | A série é comum, mas a Matriz **não recebe número** na importação (`MatrizAchadosService.java:76-82`); só grava o que a tela mandar (`:176-177`). |
| RN51 | PARCIAL | Checagem só em `GET /api/documentos/check-number` (`DocumentoNumeroController.java:46`; `DNS:141-173`) | Telas chamam antes de salvar | **Não** | As gravações aceitam o número do corpo sem conferir (ex. `RelatorioPreliminarService.java:103,203`). Não há constraint única (`B:model/cadastroBasico/Documento.java:58-59`). A concorrência só é tratada por `synchronized` (`DNS:26`), numa instância, e só em RAI/RAI-F/NA-F/Planejamento; OS, CA, SAI, NA-P, NT e Parecer ficam sem proteção. O banco local já tem RAI com número repetido. |

### F. Revisão, aprovação e histórico

| ID | Situação | Backend | Frontend | Garantida no backend? | Observação |
|---|---|---|---|---|---|
| RN52 | NÃO ENCONTRADA | `B:controller/PdfController.java:21-47` (sem conferir status) | `F:utils/documentoPdf.js:10` ("Versão Preliminar" no rodapé vem do tipo, não do status) | — | Qualquer documento gera PDF em qualquer status. |
| RN53 | DIVERGENTE | `DSS:74-124`, aceita qualquer texto em `:100`; status listados em `B:dto/TransitarStatusRequestDTO.java` | `DLP:98-124`; painel usado só em `F:pages/OrdemServico.jsx:689`, `F:pages/Comunicacao.jsx:513` e `F:pages/ItemTrabalho.jsx:665` | Não | Os status são Minuta, Em revisão, **Revisado**, Em aprovação e Aprovado. **Não há "Aguardando correções"** (nem na revisão nem na aprovação). Só o front define as transições; o backend aceita qualquer `novoStatus`. RAI, NA, NT, Parecer, SAI e Planejamento usam o componente `Status` local (Novo/Suspenso/Cancelado), que não é gravado (`F:pages/RelatorioPreliminar.jsx:908-918`). Para OS e CA a transição quebra (B1). |
| RN54 | IMPLEMENTADA | `Documento.java:62` (padrão "Minuta"); `DSS:41-44`; `ItemTrabalhoService.java:174-177`; `FDS:338` | `F:components/CriarDocumentoDropdown.jsx:160` | Sim | A conversão é feita numa leitura (GET que grava). |
| RN55 | PARCIAL | `DSS:84-98` (ao ir para Revisado ou Aprovado) | `DLP:126-147,180,288-349` | Sim, mas sem uso | Na tela não funciona: o painel lê `revisaoChecklist`/`aprovacaoChecklist`, e o DTO devolve `checklistRevisao`/`checklistAprovacao` (`B:dto/DocumentoStatusDTO.java`), então os checklists não aparecem. O modal de exceção espera os códigos `OBRIGATORIA_CHECKLIST_*`, que o backend não envia. E a transição quebra em B1. |
| RN56 | DIVERGENTE | `DSS:216-252` (3 perguntas fixas de revisão, 3 de aprovação) | `DLP:423+` (Sim/Não/N.A., observação, link) | — | As perguntas **não são as do tutorial** (figuras, referências, legibilidade, datas; pendências na aprovação) e **não são configuráveis**: estão no código. |
| RN57 | NÃO ENCONTRADA | — | `DLP:352-418` (só status) | — | Não há timeline de documentos nem de justificativas de fluxo. |
| RN58 | NÃO ENCONTRADA | Só o campo `usuarioDestinatarioId` (`TransitarStatusRequestDTO`, `HistoricoStatus.java:43`, `DSS:103-106`) | O painel não envia destinatário | — | Não há escolha de revisor, contador, notificação nem aceite. |
| RN59 | NÃO ENCONTRADA | Idem RN58 | Idem | — | Idem para aprovador. |
| RN60 | NÃO ENCONTRADA | — | Edição por equipe e perfil, comparando **nomes** (`F:pages/RelatorioPreliminar.jsx:473-490`, `F:pages/Nota.jsx:657-678`) | Não | Qualquer membro da equipe edita. Não há comentário por trecho. As telas de RAI têm edição simultânea por WebSocket (`/ws-collab`, `F:pages/RelatorioPreliminar.jsx:1113`). |
| RN61 | PARCIAL | `DSS:59-61,80-82`; `ItemTrabalhoService.java:206-208` | `F:pages/ItemTrabalho.jsx:123` | Não | Vale só para a troca de status. **Usuário anônimo é tratado como gestor** (S2), e sem login o controlador usa `admin@ghc.com.br` (`B:controller/cadastroBasico/DocumentoStatusController.java:79-85`). As rotas de conteúdo (`PATCH` de RAI, NA etc.) não olham o status. |
| RN62 | NÃO ENCONTRADA | `backend/pom.xml:41,50` (`hibernate-envers`, `spring-data-envers`), mas `@Audited` comentado em todas as entidades (ex. `Documento.java:3`, `ItemTrabalho.java:41`) | — | — | Não há versionamento. |
| RN63 | NÃO ENCONTRADA | — | — | — | — |
| RN64 | NÃO ENCONTRADA | Só o histórico de **status** (`HistoricoStatus`) | `F:pages/RelatorioPreliminar.jsx:688-692`: "Histórico" com 3 eventos **fictícios fixos** (20/07/2026), mais eventos só na memória da tela | — | Não há antes e depois do conteúdo. O painel de histórico das telas de RAI, NA, NT e Parecer engana quem lê. |

### G. Integrações

| ID | Situação | Backend | Frontend | Garantida no backend? | Observação |
|---|---|---|---|---|---|
| RN65 Power BI | NÃO ENCONTRADA | — | — | — | Não há views nem exportação. Só a API REST JSON aberta e o Swagger (`springdoc`, `SecurityConfig.java:57`) serviriam de fonte. |
| RN66 Workflow | NÃO ENCONTRADA | Só citado no texto padrão da SAI (`SolicitacaoService.java:27`) | `F:pages/Solicitacao.jsx:24` | — | — |
| RN67 Python/Gemini | NÃO ENCONTRADA | — | — | — | Nenhuma dependência nem chamada. |

## 2. Regras encontradas no código que não estão na lista

| ID | Situação | Backend | Frontend | Garantida no backend? | Observação |
|---|---|---|---|---|---|
| RN68 | IMPLEMENTADA | `DNS:63-69`; `FDS:159-160` | Menu mostra "Defina o tipo do item…" | Sim | Item sem tipo PAINT/EXTRA não gera relatório. |
| RN69 | IMPLEMENTADA | `RelatorioPreliminarService.java:84-87`; `RelatorioFinalService.java:86-96` | — | Sim | O tipo RAI/REAI é fixado na criação e não muda. O final herda tipo, número e ano do preliminar. |
| RN70 | IMPLEMENTADA | `MatrizAchadosService.java:117-137`; `PlanejamentoService.java:141-151` | Planejamento bloqueia a exclusão da questão | Sim (409) | Questão com fatos não sai do Planejamento; Planejamento com Matriz não é excluído. |
| RN71 | IMPLEMENTADA | `PlanejamentoService.java:126-137`; `MatrizAchadosService.java:99-111` | — | Sim | Salvar o Planejamento sincroniza a Matriz. |
| RN72 | IMPLEMENTADA | `ItemTrabalho.java:81-83`; `PlanejamentoService.java:113` | `F:pages/Planejamento.jsx:1356-1388` | Sim | O Serviço de Auditoria é do item (só leitura no Planejamento). Os Tipos de Auditoria (vários) são do Planejamento. |
| RN73 | IMPLEMENTADA | — | `F:pages/Planejamento.jsx:908` | Não se aplica | Horas de Trabalho do Planejamento = `horasPrevistas` do item. |
| RN74 | IMPLEMENTADA | `NotaFinalService.java:58-80` | — | Sim | A NA-F nasce da NA-P (número, ano, conteúdo). Sem NA-P, recebe o próximo número NA. |
| RN75 | IMPLEMENTADA | `ReuniaoService.java:41-49`; `VisitaService.java:41-48` | `F:pages/Reuniao.jsx`, `F:pages/Visita.jsx` | Sim (uma instância) | Várias reuniões e visitas por item, com número sequencial por ano dado na criação. |
| RN76 | IMPLEMENTADA (risco) | `AuthService.java:79-111` (cria VISITANTE já `ACTIVE`) | `F:App.jsx:72-79`; `F:pages/Register.jsx:45` | — | **Autocadastro público**: qualquer pessoa cria conta e entra como Visitante. |
| RN77 | IMPLEMENTADA (só tela) | — | `F:pages/RelatorioPreliminar.jsx:473-490` e equivalentes | Não | Edita quem é responsável, supervisor, supervisor técnico ou da equipe (comparação por **nome**), ou Gestor/Sistema. |
| RN78 | IMPLEMENTADA | `B:service/cadastroBasico/MesclaItensDocumento.java`; uso em `RelatorioPreliminarService.java:222-314` | Telas mandam as listas completas | Sim | Id de outro documento vira item novo. A recomendação é movida entre constatações do mesmo documento. A ordem é a posição na lista. |
| RN79 | IMPLEMENTADA (só tela) | — | `F:pages/Pessoa.jsx:783-797` | Não | Só o próprio usuário ou o perfil SISTEMA altera a senha. A API (`PessoaService.putUpdate`) aceita de qualquer um. |
| RN80 | PARCIAL (só tela) | — | `F:components/Status.jsx:36-58,141` | Não | Suspender ou cancelar documento exige justificativa, mas nada é gravado. |
| RN81 | IMPLEMENTADA | `SecurityConfig.java:59-61` | `F:utils/imagemDocumento.js` | Sim | Imagens dos textos são gravadas como arquivo (nome = SHA-256) e lidas sem login. |

## 3. Bugs conhecidos em 06/10

| Bug | Situação | Evidência |
|---|---|---|
| B1 — cast do principal para `Pessoa` | **Ainda presente** | `DSS:108`. O principal é `CustomUserDetails` (`JwtFilter.java:53`) ou `"anonymousUser"` → `ClassCastException` → 500 e rollback. Toda troca de status de OS e CA falha. O item de trabalho escapa porque usa `ItemTrabalhoService.transitarStatus`. A variável nem é usada. Deduzido da leitura, sem teste. |
| B2 — `BaseController` exige `ADMIN` | **Ainda presente** | `BaseController.java:32,41,50,59,69`. Com `@EnableMethodSecurity` (`SecurityConfig.java:26`), os cadastros genéricos ficam fechados para todos, exceto a listagem. |
| B5 — retorno de `aplicarValidacoes` descartado | **Ainda presente** | `PessoaService.java:94`. Além disso, `isGerente` vindo da tela é ignorado (RN16). |
| B6 — `GET /item/{id}` que cria documento | **Ainda presente** | `RelatorioPreliminarController.java:19-25` → `RelatorioPreliminarService.java:55-61`. O mesmo padrão aparece em `OrdemServicoService.java:79-100`, `ComunicacaoService.java:63-79` e nos serviços de NA-P, NT e Parecer. `GET /api/documentos-status/{tipo}/{id}` também grava (status Minuta e checklists, `DSS:41-54`). |
| B7 — `Optional` com relação 1:N | **Ainda presente** | `RelatorioPreliminarRepository.java:11`, `RelatorioFinalRepository.java:11`, `NotaPreliminarRepository.java:11`, `NotaFinalRepository.java:11`, `NotaTecnicaRepository.java:11`, `ParecerRepository.java:11`. Com dois documentos no item (IT-81 local) a consulta falha. Planejamento, Matriz, Reunião e Visita foram corrigidos (listas com `@Query`). |
| S1 — `/api/**` em `permitAll` | **Ainda presente** | `SecurityConfig.java:55`. Plano de correção de 13/11 não aplicado (`docs/seguranca/PASSO-A-PASSO-SEGURANCA.md`). |
| S2 — `isGestorOrAdmin(null) == true` | **Ainda presente** | `DSS:211`; `ItemTrabalhoService.java:235`. Somado ao recurso de usar `admin@ghc.com.br` quando não há login (`DocumentoStatusController.java:79-85`; `ItemTrabalhoService.java:163-169`). |

## 4. Resumo

Desde 06/10 mudaram as regras de RAI/REAI (tipo pelo item, séries separadas; 08–09/10), Planejamento e Matriz (Matriz só com Planejamento, questões ligadas aos cadastros, sincronização; 06–11/11), NA-F criada da NA-P com número e ano (24/11), Reunião e Visita Técnica (30/11), além de PDF, imagens e editor. Revisão e aprovação, status, justificativas, perfis e segurança **não mudaram**: `DocumentoStatusService`, `JustificativaFluxoService`, `PessoaService`, `GerenciaService`, `BaseController` e o painel do front estão iguais aos de 08/10, e os 7 bugs continuam.

As 5 divergências mais relevantes entre o tutorial e o sistema:

1. **Revisão e aprovação não funcionam (RN53–RN59):** a troca de status quebra (B1), o painel só existe em OS, CA e item, os checklists não aparecem na tela, as perguntas são outras, e não há "Aguardando correções", revisor nem aprovador.
2. **Justificativas de fluxo não são gravadas nem mostradas (RN37, RN38):** o modal pede o texto, mas ele só vai para a URL.
3. **Os modais de fluxo conferem a coisa errada (RN40, RN44, RN45)**, e nenhuma regra de fluxo ou de documento único é garantida na API (RN39, RN41, RN42).
4. **Perfis e acesso:** API sem login, anônimo conta como gestor, cadastros genéricos fechados para todos (B2), autocadastro público como Visitante, e "É gerente" sem efeito.
5. **Sem controle de conteúdo:** o final deixa editar constatações (RN31), não há versionamento (Envers desligado) e o histórico das telas de relatório é fictício (RN62–RN64). O PDF sai em qualquer status (RN52).
