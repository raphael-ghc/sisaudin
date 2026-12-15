# Sisaudin

Sistema de auditoria interna do GHC. **Este repositório é uma cópia de teste**; o código de produção fica em outro lugar e pode divergir daqui.

## Estrutura e onde ler mais

- `backend/` — Java 17, Spring Boot 4, JPA, MySQL. Regras e armadilhas em `backend/CLAUDE.md`.
- `frontend/` — React 19 + Vite. Regras e armadilhas em `frontend/CLAUDE.md`.
- `docs/HISTORICO-ENTREGAS.md` — entregas por data, versões, checklists, planos pendentes (segurança, anexos por id, processo). Leia quando o assunto for implantação, versão ou uma entrega antiga.
- `docs/alteracoes-<data>/` — material de cada entrega.
- `docs/solicitacoes/SOL-<id>/` — passagem entre os agentes do processo de desenvolvimento (`01-triagem.md`, `02-analise.md`…). A fila vem da planilha de solicitações; o agente 1 é o comando `/triagem` (`.claude/skills/triagem/SKILL.md`, que descreve as colunas e o Status Dev).
- `.claude/agents/` — subagentes `implementador` (Sonnet) e `comunicador` (Haiku), chamados pela conversa principal; uso em `docs/MULTIAGENTES.md`. Ao fim de cada tarefa delegada, acrescente uma linha em `docs/alteracoes-<data>/REGISTRO-AGENTES.md` (formato no guia); a revisão periódica é o comando `/revisao-agentes`.

## Regras gerais

- Scripts soltos na raiz (`fix_*.js`, `patch_*.py`, `recover*.py` etc.) são remendos antigos de uso único: **não execute**.
- Arquivos com `copy` ou `_backup` no nome são cópias fora do build: não edite.
- Backend: `mvnw.cmd spring-boot:run` em `backend/` (8080). Front: `npm.cmd run dev` em `frontend/` (5173). Banco MySQL local `sisaudin_novo_v10`.
- O `git` não está no PATH; use `%LOCALAPPDATA%\GitHubDesktop\app-*\resources\app\git\cmd\git.exe`.
- A API inteira está sem login (`/api/**` em `permitAll`); o plano de correção ainda não foi aplicado.
- Campo novo num documento precisa estar em três lugares: envio da tela, cópia no serviço e entidade.
- Margens do PDF e espaçamento ABNT ficam duplicados entre arquivos (detalhes nos `CLAUDE.md` de cada lado): mude nos dois.
- Hooks de bloqueio (`.claude/settings.json` → `.claude/hooks/bloqueios.ps1`) recusam: executar `fix_*`/`patch_*`/`recover*`; editar cópias (` copy`, `_backup`); merge/tag/push no main; endereço de produção no código fora do `config.js`; `findByItemTrabalhoId` sem `@Query` em repositório de subclasse de `Documento`. Se um bloqueio estiver errado, corrija o script; não contorne.
- O banco local tem números de RAI duplicados e um item (IT-81) com dois relatórios preliminares.

## Documentos de um item de trabalho

Cada item de trabalho (PAINT ou EXTRA) recebe documentos: OS, CA, SAI, Planejamento, Matriz de Achados, Nota de Auditoria (NA-P/NA-F), Nota Técnica, Parecer, Relatório Preliminar e Final, Reunião e Visita Técnica. As opções do menu "Criar Documento" e seus bloqueios vêm de `FluxoDocumentoService`.

### RAI e REAI

- Mesma estrutura e tabelas (`relatorio_preliminar`, `relatorio_final`); o campo `especial` define o tipo (`true` = REAI).
- O tipo depende do **tipo do item** (cadastro `tipoItem`, não a sigla): RAI só em item PAINT, REAI só em item EXTRA; item sem tipo não gera relatório. O parâmetro `especial` das rotas de criação não decide o tipo. Definido na criação, não muda depois.
- Cada item tem só um relatório preliminar. O final herda tipo, número e ano do preliminar.
- Numeração: sequências separadas para RAI e REAI, por ano; próximo = maior do tipo no ano + 1.
- Relatórios antigos de item EXTRA foram convertidos para REAI por script (ver histórico, 26/10).
- **Textos padrão** (modelo Word do RAI, 09/12): gravados só na criação, por `TextosPadraoRelatorio` (preliminar; final sem preliminar; criação sem item). O final criado do preliminar copia os textos dele. Nada é reaplicado depois: relatórios antigos não mudam. Partes entre colchetes (`[objeto auditado]`) são marcadores; os que têm dado no item (ano/nº, PAINT ou Extra PAINT, macroprocesso, objeto, objetivo) ou no primeiro Planejamento (riscos, escopo, amostra) saem preenchidos. A 2.5 não recebe mais o critério do universo amostral. Lista e decisões em `docs/textos-padrao-rai-reai.md` e `-plano.md`.

### Planejamento e Matriz de Achados

- Planejamento recebe número na criação (mesma sequência da Matriz); sem número mostra "Planejamento s/n". Formulário na ordem do documento (I–II, III Cronograma, IV Gerências, V Objeto com Escopo, VI, VII, VIII, Matriz de Planejamento).
- Gerências destinatárias e gerências, técnicas e riscos de cada questão são ligados aos cadastros (`planejamento_gerencia`, `planejamento_questao_gerencia`/`_tecnica`/`_tipo_risco`); uma questão pode ter várias gerências. Colunas/tabela antigas de texto ficam sem uso.
- A Matriz só existe com Planejamento (`POST /api/matriz-achados/item/{id}/importar-planejamento`). Cada questão da Matriz aponta para a do Planejamento (`questao_planejamento_id`); a Matriz só grava fatos e evidências (`matriz_achados_fato`, vários por questão). Salvar o Planejamento sincroniza a Matriz.
- Questão com fatos não pode ser excluída do Planejamento (409); Planejamento com Matriz não pode ser excluído (409).
- **Serviço de Auditoria** é do item de trabalho (`item_trabalho.tipo_servico_id`, cadastro `tipo_servico`); o Planejamento só o mostra, travado.
- **Tipo de Auditoria** é do Planejamento, vários por documento (`planejamento_tipo_auditoria`, cadastro `tipo_auditoria`). A coluna `planejamento.tipo_auditoria` ficou sem uso.
- Horas de Trabalho = `horasPrevistas` do item (já é o total da equipe).
- Seções de anexo: `Questão Planejamento {id} - Conteúdo|Critérios`, `Fato Matriz {id}`, `Evidência Matriz {id}`. Não use a posição da questão no nome.

### Outros documentos

- **Parecer**: sem constatações nem recomendações. Só introdução, objetivo, escopo de avaliação, análise dos fatos (opcional), conclusão (`consideracoes`) e anexos.
- **NA-F** é criada a partir da NA-P e herda número e ano; nenhuma nota vem do RAI-P.
- **Reunião e Visita Técnica**: várias por item; número sequencial por ano dado na criação (sem o compartilhamento por item do `DocumentoNumeroService`). Papéis de trabalho em `Reunião {id} - Texto` / `Visita {id} - Texto`.
- **Chaves dos anexos de seção** são posicionais e compartilhadas entre preliminar e final do mesmo item: não renomeie (ver `frontend/CLAUDE.md`). O item do final não guarda de qual item do preliminar veio.
