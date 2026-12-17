# Desenvolvimento com vários agentes (Opus, Sonnet e Haiku)

Guia de uso no Claude Code (VS Code) com o plano Pro. Criado em 15/12/2026, em teste: os números e regras abaixo devem ser revistos pela rotina da seção 6.

## 1. A ideia

Cada etapa usa o modelo mais barato que dá conta dela. A cota do plano Pro (janela de 5 horas e limite semanal) é gasta pelo volume de texto que cada modelo processa, e o Opus pesa bem mais que o Sonnet, que pesa bem mais que o Haiku.

| Quem | Modelo | Faz | Não faz |
|---|---|---|---|
| Conversa principal (orquestrador) | Opus no planejamento, Sonnet no resto (`/model opusplan`) | Entende o pedido, investiga, planeja, delega, revisa o que volta, decide | Trabalho mecânico longo |
| `implementador` | Sonnet, esforço médio | Altera o código conforme o plano; escreve o teste de unidade do defeito quando a correção é numa regra do backend; compila, roda build/lint e relata, incluindo os efeitos no banco | Commit, mensagens, decidir arquitetura |
| `comunicador` | Haiku, esforço baixo | Commit no padrão `Área: o que mudou`; mensagens de WhatsApp e e-mail para a AUDIN | Enviar mensagens, push, merge |

Definições: [.claude/agents/implementador.md](../.claude/agents/implementador.md) e [.claude/agents/comunicador.md](../.claude/agents/comunicador.md).

### Relação com o processo de solicitações

| Etapa do processo | Quem faz |
|---|---|
| 1. Triagem | `/triagem` |
| 2. Análise (`docs/solicitacoes/SOL-<id>/02-analise.md`) | Conversa principal, com Opus (modo de planejamento) |
| 3. Implementação | `implementador`, revisado pela conversa principal |
| 4. Entrega (commit, mensagens) | `comunicador`; versão, homologação e merge continuam com o desenvolvedor |

Os subagentes **não** escrevem na planilha de solicitações.

## 2. Preparação (uma vez por sessão)

1. Abra a conversa do Claude Code no VS Code com o checkout no ramo de trabalho (`patch-*`).
2. Digite `/model opusplan`: no modo de planejamento usa o Opus; fora dele, o Sonnet. Se o Opus não aparecer na sua assinatura, use `/model sonnet`.
3. Confira que os agentes aparecem em `/agents`.

## 3. Roteiro de uma tarefa

1. **Planejar (Opus).** Entre no modo de planejamento (Shift+Tab até "plan mode") e peça a análise. Exemplo:
   > Analise a SOL-7 e monte o plano de implementação: arquivos, regras do CLAUDE.md que se aplicam e critério de pronto.

   Aprove o plano. Ao sair do modo de planejamento, a conversa passa para o Sonnet.
2. **Implementar (Sonnet, subagente).** Peça a delegação explicitamente:
   > Passe o plano para o implementador. Inclua os arquivos, as regras e o critério de pronto.

   O implementador começa do zero: o plano precisa citar arquivos, regras e o que conta como pronto. Ele devolve um relatório curto.
3. **Revisar (conversa principal).** A conversa confere o relatório e o diff, com o roteiro do modelo de PR de `docs/PROCESSO-GCS-DEVOPS.md` (3.4):
   - **Sintoma e causa:** a correção ataca a causa da análise, não só o sintoma?
   - **Correção:** o diff fica no que o plano pediu? Campo novo nos três lugares? Margens/ABNT nos dois lados?
   - **Teste:** se a correção é numa regra do backend, veio o teste de unidade do defeito, e ele passou?
   - **Efeitos no banco:** coluna nova, alterada ou que fica sem uso; precisa de classe de migração? Isso vai para o checklist da implantação.
   - **Configuração:** nada de senha, `.env*` ou endereço de produção fora do `config.js`.

   Se algo estiver errado, ela devolve ao implementador com a correção (isso conta como "devolução" no registro).
4. **Testar pela tela (você).** Siga o roteiro que o implementador deixou.
5. **Comunicar e registrar (Haiku, subagente).**
   > Chame o comunicador: commit dos arquivos X e Y no ramo atual e mensagens de WhatsApp e e-mail para a versão [versão], gravadas em docs/alteracoes-2026-12-16/.

   O comunicador só escreve: você revisa e envia as mensagens.
6. **Registrar.** A conversa principal acrescenta uma linha no registro (seção 5). Peça, se ela esquecer:
   > Registre a tarefa no REGISTRO-AGENTES.md.
7. **Limpar.** Antes da próxima tarefa, `/clear`. Numa tarefa longa, `/compact`.

### Quando sair do roteiro

- **Bug de causa obscura:** investigue na conversa principal com o Opus (modo de planejamento); não peça ao implementador para "descobrir".
- **Mudança de 1 ou 2 linhas:** não delegue; a conversa principal faz direto. Delegar custa a releitura do contexto pelo subagente.
- **Implementador devolveu duas vezes a mesma tarefa:** o plano está fraco. Volte ao passo 1.
- **Merge de ramos e conflitos:** com você, não com os agentes (os hooks bloqueiam merge, tag e push no `main`).

## 4. Para economizar cota

- O que mais gasta é a conversa principal longa: cada mensagem reprocessa o histórico. Use `/clear` entre tarefas e `/compact` em tarefas longas.
- Os subagentes devolvem resumos curtos; o que eles leram não entra na conversa principal.
- Não peça ao Opus trabalho mecânico (ler muitos arquivos, formatar texto).
- `/effort` reduz o raciocínio em tarefas diretas.
- Acompanhe o consumo com `/usage`.

## 5. Registro por entrega

Arquivo `docs/alteracoes-<data>/REGISTRO-AGENTES.md`, na pasta da entrega (uma pasta por entrega evita conflito entre ramos). Uma linha por tarefa delegada:

```markdown
| Data | Tarefa | Ramo | Planejou | Devoluções | Verificação de 1ª | Teste de unidade | Commit ok | Ajuste nas mensagens | Defeito na homologação | Observação |
|---|---|---|---|---|---|---|---|---|---|---|
| 16/12 | SOL-7 Bloqueio da OS aprovada | patch-sol-7 | Opus | 1 | não (lint) | sim, pegou 1 erro | sim | pequeno | — | plano não citou o PDF |
```

- **Teste de unidade:** "sim", "sim, pegou N erro(s)" (falhou antes de a correção ficar pronta), "não se aplica" (só front, PDF) ou "não" com o motivo.

- **Devoluções:** quantas vezes a conversa principal mandou o implementador corrigir.
- **Verificação de 1ª:** build/lint/compilação passou na primeira entrega do implementador.
- **Commit ok:** ramo certo, só os arquivos pedidos, mensagem no padrão.
- **Ajuste nas mensagens:** nenhum / pequeno / grande. **Você preenche** depois de enviar.
- **Defeito na homologação:** preencha depois de testar; "—" se não houve.

## 6. Revisão periódica

**Quando:** a cada 2 semanas ou a cada 5 tarefas registradas, o que vier primeiro. Rode no `main` depois dos merges, para ver os registros de todos os ramos.

**Como:** comando `/revisao-agentes` ([.claude/skills/revisao-agentes/SKILL.md](../.claude/skills/revisao-agentes/SKILL.md)), com o modelo em Sonnet. Ele lê os registros, o `git log` e as análises das solicitações; calcula os indicadores; e propõe ajustes. Antes, anote quantas vezes a janela de 5 horas esgotou no período e o percentual semanal do `/usage`: ele vai perguntar.

**Indicadores e o que fazer:**

| Indicador | Bom | Sinal de alerta → ajuste |
|---|---|---|
| Devoluções por tarefa | ≤ 0,5 | > 1 → planos mais detalhados; se for num tipo de tarefa (ex.: PDF), regra nova no `CLAUDE.md` ou mais esforço no implementador |
| Verificação de 1ª | ≥ 80% | < 60% → incluir no plano os comandos de verificação e as armadilhas do lado alterado |
| Defeitos na homologação | ≤ 1 em 5 tarefas | Mais → revisar o passo 3 (revisão do diff) e o roteiro de teste |
| Correções do backend com teste de unidade | ≥ 70% | Menos → ver nas observações por quê (classe difícil de testar? plano não pediu?) |
| Testes que pegaram erro antes da homologação | contar | Zero por vários ciclos e custo alto → restringir os testes às regras da seção 6 do GCS |
| Commits fora do padrão | 0 | Qualquer um → corrigir as instruções do comunicador |
| Ajuste grande nas mensagens | ≤ 1 em 5 | Mais → ajustar o modelo de texto; se persistir, comunicador em Sonnet |
| Janela de 5 h esgotada | raro | Frequente → menos Opus, `/clear` mais cedo, delegar mais ao Haiku |

Cada ajuste aprovado vira commit no ramo `processo-desenvolvimento` com o motivo, e uma linha na seção 7.

## 7. Histórico de ajustes

| Data | Ajuste | Motivo |
|---|---|---|
| 15/12/2026 | Criação: implementador (Sonnet), comunicador (Haiku), orquestrador em `opusplan` | — |
| 15/12/2026 | Contribuições do `PROCESSO-GCS-DEVOPS.md`: efeitos no banco no relatório; build `--mode nginx` com conferência de endereço; itens de configuração fora do commit; revisão pelo roteiro do PR; teste de unidade do defeito nas regras do backend; padrão de commit `Área: o que mudou` | Testes manuais funcionam, mas defeitos já corrigidos voltaram (salvamento, 400 do Planejamento); o commit segue a prática do repositório |
