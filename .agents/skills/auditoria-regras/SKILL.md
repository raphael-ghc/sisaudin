---
name: auditoria-regras
description: >-
  Orquestrador de auditoria e manutenção contínua das regras de negócio e requisitos do Sisaudin.
  Use quando o usuário pedir auditoria completa das regras/requisitos, verificação de consistência
  periódica (quinzenal), ou validação de impacto em regras a cada entrega/ramo/PR.
---

# Auditoria e Orquestração de Regras de Negócio e Requisitos — Sisaudin

Esta skill padroniza a auditoria contínua entre o **código real** (`backend/` + `frontend/`), as **regras técnicas** (`CLAUDE.md`, `backend/CLAUDE.md`, `frontend/CLAUDE.md`) e a **base viva de negócio** (`docs/REGRAS-NEGOCIO.md` e `docs/REQUISITOS.md`).

> **Regra de ouro (governança):**
> - Nunca execute o backend/banco nem altere código-fonte durante uma auditoria (somente leitura do código e do histórico Git).
> - Em execuções **periódicas**, **nunca** edite `docs/REGRAS-NEGOCIO.md`, `docs/REQUISITOS.md` nem os `CLAUDE.md` diretamente: grave apenas o relatório datado em `docs/auditorias/verificacao-regras-AAAA-MM-DD.md` com propostas de atualização para aprovação do usuário.
> - O `git` nesta máquina está em `%LOCALAPPDATA%\GitHubDesktop\app-*\resources\app\git\cmd\git.exe`.
> - Nunca execute scripts soltos da raiz (`fix_*`, `patch_*`, `recover*`) nem leia cópias (` copy`, `_backup`) como código ativo.

---

## Fontes de Verdade

1. **Base viva (consolidada):**
   - `docs/REGRAS-NEGOCIO.md` — catálogo unificado de regras de negócio (domínios A–H), situação real (`IMPLEMENTADA`, `PARCIAL`, `DIVERGENTE`, `NÃO ENCONTRADA`), evidência `arquivo:linha` e garantia no backend.
   - `docs/REQUISITOS.md` — catálogo unificado de requisitos funcionais (`RF`), não funcionais (`RNF`), restrições, bugs conhecidos (`B*`/`S*`) e rastreabilidade para testes (`TESTES-SISTEMA.html` e Cypress).
2. **Relatórios datados:**
   - `docs/auditorias/verificacao-regras-AAAA-MM-DD.md` — fotografia periódica (cada relatório registra o ramo, o hash do commit analisado e o delta desde a última auditoria).
3. **Guias técnicos e histórico:**
   - `CLAUDE.md`, `backend/CLAUDE.md`, `frontend/CLAUDE.md`, `docs/HISTORICO-ENTREGAS.md`, `docs/alteracoes-2026-10-27/TESTES-SISTEMA.html`.

---

## Os 8 Domínios de Auditoria

| Código | Domínio | Principais referências no código |
|---|---|---|
| **A** | PAINT/RAINT, RAI/REAI e Textos Padrão | `ItemTrabalho.java`, `DocumentoNumeroService.java`, `RelatorioPreliminarService.java`, `RelatorioFinalService.java`, `TextosPadraoRelatorio.java`, `marcadores.js` |
| **B** | Item de Trabalho, Pessoas, Gerências e Segurança/Acesso | `ItemTrabalhoService.java`, `PessoaService.java`, `GerenciaService.java`, `AuthService.java`, `SecurityConfig.java`, `BaseController.java`, `PrivateRoute.jsx`, `ItemTrabalho.jsx` |
| **C** | Fases, Planejamento, Matriz, Parecer, NA-F, Reunião e Visita | `PlanejamentoService.java`, `MatrizAchadosService.java`, `NotaFinalService.java`, `ParecerService.java`, `ReuniaoService.java`, `VisitaService.java`, `RegistroSimples.jsx` |
| **D** | Fluxo de Documentos e Justificativas | `FluxoDocumentoService.java`, `JustificativaFluxoService.java`, `CriarDocumentoDropdown.jsx`, `DocumentWorkflowModal.jsx` |
| **E** | Numeração e Sequências | `DocumentoNumeroService.java`, `DocumentoNumeroController.java`, `DuplicateNumberModal.jsx` |
| **F** | Revisão, Aprovação, Status e Histórico | `DocumentoStatusService.java`, `DocumentoStatusController.java`, `DocumentLifecyclePanel.jsx`, `Status.jsx` |
| **G** | PDF na Folha Timbrada, ABNT, Editor, Imagens, Anexos, Assinaturas e Janela | `PdfGeneratorService.java`, `ImagemDocumentoController.java`, `AnexoDocumentoController.java`, `documento.css`, `documentoPdf.js`, `RichTextEditor.jsx`, `JanelaDocumento.jsx`, `ListaArquivosAnexo.jsx` |
| **H** | Listas, Arrasto, Ordem, Salvamento, Migrações e Paginação | `MesclaItensDocumento.java`, `idsDocumento.js`, `*Migration.java`, `ItemTrabalhoList.jsx`, `NotaPreliminar.jsx`, `RelatorioPreliminar.jsx`, `RelatorioFinal.jsx`, `NotaFinal.jsx` |

---

## Modos de Execução

### Modo 1: Auditoria Completa (`completa`)
Use para criar ou recertificar integralmente a linha de base de regras e requisitos.

1. Registre o ramo atual e o commit `HEAD` via `git rev-parse --short HEAD` e `git log -1 --format="%h %ad %s" --date=short`.
2. **Orquestração em paralelo:**
   - Se `run_workflow` (Python 3) estiver disponível, execute `.agents/skills/auditoria-regras/workflow_auditoria.py` com `Args={"modo": "completa"}`.
   - Caso contrário (ou quando preferir subagentes diretos), lance subagentes `research` em paralelo — um por bloco de domínios (`A+E`, `B+F`, `C+D`, `G+H`) — para inspecionar o código real e devolver evidências `arquivo:linha`, situação e divergências.
3. **Consolidação (modelo de raciocínio profundo — Gemini 4 Carbon ou Neon High):**
   - Cruzar todos os achados com `docs/REGRAS-NEGOCIO.md`, `docs/REQUISITOS.md` e `CLAUDE.md`.
   - Classificar cada regra: `IMPLEMENTADA`, `PARCIAL`, `DIVERGENTE`, `NÃO ENCONTRADA` e indicar `Garantida no backend? (Sim / Parcial / Não)`.
   - Conferir status de todos os bugs/riscos conhecidos (`B1`, `B2`, `B5`, `B6`, `B7`, `S1`, `S2` e novos encontrados).
4. **Saídas:**
   - Criar `docs/auditorias/verificacao-regras-AAAA-MM-DD.md`.
   - Com aprovação do usuário (ou quando solicitado explicitamente), atualizar `docs/REGRAS-NEGOCIO.md` e `docs/REQUISITOS.md`.

---

### Modo 2: Verificação a Cada Entrega (`entrega`)
Use antes do merge/implantação de um ramo `patch-*` ou logo após concluir uma tarefa/SOL.

1. Obtenha os commits e arquivos alterados:
   - `git diff --name-status main...HEAD` (ou o intervalo de commits informado pelo usuário).
2. Mapeie automaticamente os domínios afetados (A–H) a partir dos caminhos modificados.
3. Execute o **Checklist de Consistência por Entrega**:
   - **Regras tocadas:** alguma `RN` ou `RF`/`RNF` em `docs/REGRAS-NEGOCIO.md` / `docs/REQUISITOS.md` mudou de comportamento ou ficou obsoleta?
   - **Novas regras:** o diff introduziu regra de negócio ainda não catalogada?
   - **Duplicações obrigatórias:**
     - Campo novo de documento está nos 3 lugares (envio da tela + cópia no serviço + entidade)?
     - Margens/ABNT alteradas nos 2 lados (`PdfGeneratorService.java` + `documento.css` / `RichTextEditor.jsx`)?
     - Se houve mudança em telas de relatório/nota, foi replicada nas telas irmãs (`RAI-P`, `RAI-F`, `NA-P`, `NA-F`, `NT`, `Parecer`)?
   - **Armadilhas conhecidas:** `findByItemTrabalhoId` sem `@Query`? Chaves posicionais de anexo renomeadas? `div:empty` escondendo marcador? `.page` voltando a `flex` na impressão?
   - **Testes e versões:** precisa atualizar `docs/alteracoes-2026-10-27/TESTES-SISTEMA.html`, `frontend/cypress/e2e/sisaudin-testes-sistema.cy.js` ou `frontend/src/data/versoes.js`?
4. Entregue um **Parecer de Entrega** curto contendo:
   - Status (`APROVADA`, `APROVADA COM ATUALIZAÇÃO DE DOCS`, `BLOQUEADA POR DIVERGÊNCIA`);
   - Lista exata de atualizações sugeridas em `docs/REGRAS-NEGOCIO.md`, `docs/REQUISITOS.md`, `CLAUDE.md` e testes;
   - Só aplique as atualizações nos `.md` após confirmação do usuário.

---

### Modo 3: Verificação Periódica de Consistência (`periodica`)
Executada automaticamente a cada 15 dias (segunda-feira às 09:00 `America/Sao_Paulo`) ou sob demanda.

1. **Verificação de janela quinzenal (apenas em disparo agendado):**
   - Liste `docs/auditorias/verificacao-regras-*.md`. Se o relatório mais recente tiver menos de 12 dias (a menos que o usuário peça execução forçada), encerre registrando que a janela quinzenal ainda não venceu.
2. **Coleta de delta:**
   - Leia o cabeçalho do último relatório em `docs/auditorias/` para obter o `commit_base` anterior.
   - Rode `git log <commit_base>..HEAD --oneline --stat` no `main` (e liste ramos ativos com `git branch -vv`).
   - Se não houve novos commits desde `commit_base`, verifique rapidamente se há pendências em `docs/HISTORICO-ENTREGAS.md` e registre relatório sucinto ("Sem drift de código desde `<commit_base>`").
3. **Verificação focada + amostragem:**
   - Audite todos os domínios tocados pelos novos commits comparando código × `docs/REGRAS-NEGOCIO.md` × `docs/REQUISITOS.md` × `CLAUDE.md`.
   - Revalide também os bugs críticos em aberto (`B1`, `B2`, `B5`, `B6`, `B7`, `S1`, `S2`) para detectar se algum foi corrigido sem atualizar a documentação.
4. **Entrega (somente relatório — nunca edita base viva sem aprovação):**
   - Grave `docs/auditorias/verificacao-regras-AAAA-MM-DD.md` contendo:
     1. Metadados (`Data`, `Ramo`, `Commit anterior`, `Commit atual`, `Total de commits no período`).
     2. Resumo executivo (regras alteradas, novas regras no código, divergências detectadas, bugs resolvidos/pendentes).
     3. Seção **"Propostas de atualização (aguardando aprovação)"** com blocos prontos para aplicar em `docs/REGRAS-NEGOCIO.md`, `docs/REQUISITOS.md` e `CLAUDE.md`.
