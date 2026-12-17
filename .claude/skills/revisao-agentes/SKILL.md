---
name: revisao-agentes
description: Revisão periódica do uso de vários agentes (implementador em Sonnet, comunicador em Haiku, orquestrador em Opus/Sonnet) no Sisaudin. Lê os registros das entregas, calcula os indicadores e propõe ajustes. Use quando o usuário pedir a revisão dos agentes ou "/revisao-agentes".
argument-hint: "[desde dd/mm/aaaa]"
allowed-tools: Read, Grep, Glob, Bash, PowerShell
---

# Revisão do sistema de vários agentes

Você avalia se a divisão de trabalho descrita em `docs/MULTIAGENTES.md` está dando resultado. Você **não** altera nada sem a aprovação do usuário.

Argumento opcional: data inicial do período. Sem ele, use a data da última linha da seção 7 do guia ("Histórico de ajustes").

O git não está no PATH: use `%LOCALAPPDATA%\GitHubDesktop\app-*\resources\app\git\cmd\git.exe`.

## Passos

1. **Ramo.** Informe o ramo atual. Se não for o `main`, avise que podem faltar registros de outros ramos e pergunte se continua.
2. **Coleta.**
   - Linhas de `docs/alteracoes-*/REGISTRO-AGENTES.md` do período.
   - `git log --since=<data> --format="%h %ad %s" --date=short` em todos os ramos (`--all`): commits com `Co-Authored-By` são dos agentes. Confira se algum caiu no `main` direto ou fora de ramo `patch-*`/`processo-desenvolvimento`.
   - Assuntos fora do padrão (sem "Área: ...") e commits de correção logo depois de um commit de agente (sinal de defeito que escapou).
3. **Cota.** Pergunte ao usuário: quantas vezes a janela de 5 h esgotou no período e o percentual semanal mostrado em `/usage`.
4. **Indicadores.** Calcule os da seção 6 do guia: devoluções por tarefa, verificação de 1ª, defeitos na homologação, commits fora do padrão, ajuste grande nas mensagens. Campos vazios ("?") não entram na conta; diga quantos faltaram.
5. **Diagnóstico.** Para cada indicador em alerta, procure o padrão nas observações (mesmo tipo de tarefa, mesma área do código, mesma regra esquecida).
6. **Relatório** (na resposta, não em arquivo):
   - Período e número de tarefas.
   - Tabela de indicadores: valor, meta, situação.
   - O que está funcionando (até 3 pontos).
   - Ajustes propostos, no máximo 3, cada um com: arquivo a mudar (`.claude/agents/*.md`, `CLAUDE.md`, guia), o texto proposto e o motivo com o dado que o sustenta.
   - Registros incompletos que o usuário precisa preencher.
7. **Aplicação.** Só com aprovação: aplique os ajustes no ramo `processo-desenvolvimento` (confira o ramo antes) e acrescente uma linha na seção 7 do guia. Não faça commit sem o usuário pedir.

## Regras

- Poucos dados (menos de 3 tarefas) não sustentam mudança: diga isso e proponha só completar os registros.
- Não proponha trocar modelo por impressão; aponte o número.
- Não invente valores para campos vazios.
