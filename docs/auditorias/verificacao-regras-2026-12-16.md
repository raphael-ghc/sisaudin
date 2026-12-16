# Relatório de Auditoria de Regras de Negócio e Requisitos — 16/12/2026

| Campo | Valor |
|---|---|
| **Data da auditoria** | `2026-12-16` |
| **Modo** | Auditoria completa (`completa`) — linha de base inicial do orquestrador |
| **Ramo analisado** | `main` |
| **Commit anterior (baseline de 08/12)** | `d768b78` (`04/12/2026`) |
| **Commit atual (`commit_base` para próxima periódica)** | `1b00f62` (`15/12/2026`) |
| **Versão atual no `versoes.js`** | `2026.11.2.0.4` |
| **Método** | Somente leitura do código-fonte e histórico Git (7 agentes auditores paralelos por domínio via `workflow_auditoria.py`); aplicação e banco **não** foram executados. |

---

## 1. Resumo Executivo

Foram auditados **todos os 8 domínios (A a H)** cobrindo o catálogo histórico de regras (`RN01`–`RN81`), as regras e requisitos da `2026.11.2` (`RF-01`–`RF-41`, `RNF-01`–`RNF-12`) e os **14 commits** entrados no `main` desde a verificação anterior (`d768b78`, `04/12/2026` → `1b00f62`, `15/12/2026`), abrangendo as versões `2026.11.2.0.2`, `2026.11.2.0.3`, `2026.11.2.0.4` e `processo-desenvolvimento`.

### Evoluções consolidadas desde 04/12/2026 (incorporadas na base viva)
1. **Textos padrão do RAI/REAI e destaque de `[marcadores]` (`1d618e9`, 09/12):** `TextosPadraoRelatorio.java`, reportes padrão em `RelatorioFinal.jsx` e `frontend/src/utils/marcadores.js` (21 pontos no RAI-P e 23 no RAI-F + confirmação antes do PDF).
2. **PDF paisagem e fim das páginas em branco (`b9415cd`, `ed928ac`, `08e57f0`, 10–11/12):** remoção de `size` no `@page` de `PdfGeneratorService.aplicarMargens`, logotipo centralizado por largura, `.page { display: block !important; }` na impressão e `.plano-acao-constatacao` + títulos `CONSTATAÇÃO 01` no Plano de Ação.
3. **Assinaturas gov.br e Gerente / Supervisor Técnico (`1f16a34`, `99878a0`, `e041a7c`, `1034da6`, 10–14/12):** margem superior `95px` (~2,5 cm) nas 7 telas, `.bloco-assinaturas` com `break-inside: avoid`, "Gerente" com opção `(em branco)` em `ItemTrabalho.jsx` e Supervisor Técnico no bloco de aprovação ao lado do Gerente.
4. **Salvamento da NA-P/NA-F/RAI-P/RAI-F (`b828cb1`, `0759f4f`, 10–14/12):** `NotaPreliminarRecomendacaoMigration`, `frontend/src/utils/idsDocumento.js` (`serverId` + `"Erro ao salvar"`) e mudança de semântica da recomendação movida entre constatações (passou a clonar com novo `id` para contornar `orphanRemoval=true`).
5. **Paginação da lista de Itens de Trabalho (`f0fdf8e`, 04/12):** trava `targetItemTratadoRef` em `ItemTrabalhoList.jsx`.

### Bugs estruturais anteriores (`06/10` / `08/12`) — situação atual
Todos os **7 bugs/riscos críticos anteriores permanecem abertos**, pois `DocumentoStatusService`, `JustificativaFluxoService`, `PessoaService`, `GerenciaService`, `BaseController`, `SecurityConfig` e `DocumentLifecyclePanel` não mudaram desde `08/10`:
- **Abertos:** `B1`, `B2`, `B5`, `B6` *(escopo ampliado para 9 controladores GET + status)*, `B7` *(afeta também `ReuniaoBuscaConjuntaService`)*, `S1`, `S2`.

---

## 2. Novos Achados e Divergências Descobertos nesta Auditoria (16/12/2026)

### A. Bugs / Defeitos de Código Novos ou Mais Graves que o Registrado em 08/12
1. **`B8` — Reportes de recomendação movida nos finais (`RAI-F` e `NA-F`) recriados a cada auto-save:**
   - *Evidência:* `frontend/src/utils/idsDocumento.js:25-46`, `RelatorioFinal.jsx:1228-1235`, `NotaFinal.jsx:1221-1228`.
   - *Causa:* `comoItemNovo(draggedItem)` limpa `serverId` e gera `id` provisório apenas na recomendação, mantendo os `id` antigos nos `reportes` filhos. No salvamento, o backend cria novos reportes com novos `id`, `guardarIdsSalvos` rejeita o nível `reportes` (porque `idParaEnvio` ≠ `id` salvo) e os auto-saves seguintes apagam e recriam os reportes repetidamente. (Há também mutação in-place via `.splice()` antes de `setConstatacoes` nas 4 telas.)
2. **`B9` — Prévia do Planejamento lê nomes de campos inexistentes do Item de Trabalho:**
   - *Evidência:* `frontend/src/pages/Planejamento.jsx:898-906` lê `itemTrabalho?.origemDemanda` e `itemTrabalho?.riscoItem`, enquanto `ItemTrabalho.java:91,95` expõe `origem` e `nivelRisco` — exibindo sempre os fallbacks fixos `'Obrigação Legal'` e `'Médio'`.
3. **`B10` — Contrato quebrado entre `DocumentLifecyclePanel.jsx` e DTOs do backend:**
   - *Evidência:* `DocumentLifecyclePanel.jsx:180,280` espera `revisaoChecklist`, `aprovacaoChecklist` e `podeAprovar` (que não existem em `DocumentoStatusDTO.java:23-24`, que envia `checklistRevisao`/`checklistAprovacao`), e `:380` lê `h.usuarioNome || h.usuarioUsername` (inexistentes em `HistoricoStatus.java:35-38`, exibindo sempre `'Usuário Sistema'`).
4. **`RN16` — Gestão de gerente impossível também via API de Gerência:**
   - *Evidência:* `Gerencia.java:53-54` anota `gerente` com `@JsonIgnore` + `@JsonProperty(access = READ_ONLY)` e `Gerencia.jsx:400-442` comenta o seletor e exibe campo inexistente `gerenteAtual`.
5. **`RN17` — Tokens e refresh tokens de usuários inativados continuam válidos:**
   - *Evidência:* `JwtService.java:118-120` e `AuthService.java:118-128` não verificam `isEnabled()` / `status == "ACTIVE"`.
6. **`RN18` — Checkbox "É usuário do sistema?" comentado em `Pessoa.jsx:762-773`:** impede promover uma pessoa para usuário pela interface.
7. **`ItemTrabalho.jsx` — Falhas de `isReadOnly`:** `SearchableSelect` local (`:24-99`) ignora a prop `disabled`, o botão Excluir (`:693-700`) ignora `isReadOnly`, e `VISITANTE` não é bloqueado em `:136-137`.
8. **Duplicação potencial de `RelatorioFinal` via API:** `POST /api/relatorios-final/create-from-preliminar/{id}` (`RelatorioFinalController.java:51-56`) não verifica se já existe `RelatorioFinal` no item (diferente do `GET /item/{id}`).
9. **Sobrecarga `ParecerService.saveOrUpdate(Parecer dto)` (`:74-100`):** não copia `objetivo`, `escopoAvaliacao` nem `analiseFatos` (hoje o controller chama `updateById`).
10. **`ItemTrabalhoService.java:171-177`:** tenta persistir `status = "Minuta"` dentro de método anotado com `@Transactional(readOnly = true)`.
11. **Paginação / filtros residuais em `ItemTrabalhoList.jsx`:** `filtroItemPessoa` falta nas dependências do `useEffect` que zera `currentPage` (`:195-206`), e `filtroItemFase`/`filtroItemStatus` não entram em `activeFiltersCount` (`:119-132`).

### B. Divergências entre Documentação e Código
1. **`RN-22` / `RF-30` / `RN78` (recomendação movida):** o texto de `docs/alteracoes-2026-11-25/REGRAS-NEGOCIO-2026.11.2.md:160-165` e `verificacao-regras-negocio-2026-12-08.md:121` dizia que a recomendação mantinha o mesmo `id`; desde `10/12` (`b828cb1`), ela é clonada com novo `id` (já corrigido na base viva `docs/REGRAS-NEGOCIO.md`).
2. **`docs/textos-padrao-rai-reai.md` × `TextosPadraoRelatorio.java`:**
   - Seção 2.6 (`TextosPadraoRelatorio.java:56`): gera `<ol>` (numérica) em vez de `<ol type="a">` (`doc:111`).
   - Seção 2.7 (`TextosPadraoRelatorio.java:138`): gera `[período]` em vez de `[período/anos]` (`doc:121`).
3. **`backend/CLAUDE.md:17`:** não lista `NotaPreliminarRecomendacaoMigration` entre as conversões de subida (cita apenas na linha 26) e lista incorretamente `RelatorioEspecialMigration` como registrada em `sisaudin_migracao` (ela não consulta nem grava em `sisaudin_migracao`).
4. **`verificacao-regras-negocio-2026-12-08.md` (correções de fato):**
   - `RN60`: `/ws-collab` está comentado em todas as telas e inexistente no backend.
   - `RN24`: `Planejamento.jsx` cadastra questões inline (`CadastroQuestaoModal.jsx` é componente órfão).
   - `RN48`: `DuplicateNumberModal` é renderizado em 10 telas, não 11 (`ReuniaoBuscaConjunta.jsx` tem import/código morto).
5. **Constantes mortas com URL de produção (`RNF-09`):** 6 arquivos `*Api.js` (`notaFinalApi`, `notaPreliminarApi`, `notaTecnicaApi`, `parecerApi`, `relatorioFinalApi`, `relatorioPreliminarApi`, linha 3) ainda contêm `https://sisaudin.ghc.com.br/api/...` não utilizado.
6. **Tela legada `Nota.jsx` (ainda roteada em `App.jsx:365-390,531`):** fora do padrão `documentoPdf.js`, `JanelaDocumento.jsx`, ABNT e `documento.css`.
7. **Rótulo "Supervisor" residual após `e041a7c`:** ainda aparece em `ItemTrabalhoList.jsx:686,861`, `Planejamento.jsx:872`, `Comunicacao.jsx:27,972`, `RegistroSimples.jsx:460` e cartões de formulário de RAI/NA/Parecer; e `RegistroSimples.jsx:455-464` omite `supervisorTecnico` na prévia.
8. **Emoji `📄` residual em anexos tipo `arquivo`:** mantido no bloco inline das 6 telas (removido apenas em `ListaArquivosAnexo.jsx:29`).

---

## 3. Propostas de Atualização (Aguardando Aprovação)

1. **`backend/CLAUDE.md` (linha 17):** incluir `NotaPreliminarRecomendacaoMigration` na lista de migrações com registro em `sisaudin_migracao` e mover `RelatorioEspecialMigration` para uma nota separada esclarecendo que roda sem registro em `sisaudin_migracao`.
2. **`frontend/CLAUDE.md`:** registrar o achado das 6 constantes mortas em `*Api.js` (para limpeza futura) e sinalizar `Nota.jsx` como tela legada fora do `documentoPdf.js`.
3. **`docs/textos-padrao-rai-reai.md` ou `TextosPadraoRelatorio.java`:** alinhar 2.6 (`<ol>` vs `<ol type="a">`) e 2.7 (`[período]` vs `[período/anos]`).
4. **Prioridades sugeridas para backlog de correção (SOLs):**
   - *Curto prazo (rápidas):* corrigir `B8` (`comoItemNovo` limpar também `id`/`serverId` de `reportes` filhos), corrigir `B9` (`Planejamento.jsx:898-906`), remover as 6 constantes mortas de URL de produção e o emoji `📄` inline dos anexos tipo arquivo.
   - *Médio prazo:* plano de segurança (`S1`, `S2`, `B2`, `RN17`) e correção de `B1`/`B10` (status e checklists) + gravação de `JustificativaFluxo` (`RN37`).
