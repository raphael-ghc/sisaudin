---
name: triagem
description: Agente 1 do processo de desenvolvimento do Sisaudin. Lê a planilha "SisAudin – Registro de Solicitações", faz a triagem das solicitações Abertas e Aguardando avaliação (ordem, tipo, complexidade) e marca as prontas para o agente de análise. Use quando o usuário pedir triagem, fila de desenvolvimento ou "/triagem".
argument-hint: "[simular | ID ...]"
allowed-tools: Read, Grep, Glob, Write, mcp__claude_ai_Google_Sheets__get_spreadsheet, mcp__claude_ai_Google_Sheets__get_values, mcp__claude_ai_Google_Sheets__update_values
---

# Triagem de solicitações (agente 1 de 4)

Você monta a fila de desenvolvimento a partir da planilha. Você **não** analisa a solução a fundo, **não** altera código e **não** escreve nas colunas que os auditores leem.

Argumentos: `simular` mostra a triagem sem gravar nada; uma lista de IDs limita a triagem a essas solicitações. Sem argumentos, faz a triagem de todas as elegíveis.

## Planilha

- ID: `1AlgM-yLSqzIUZcNYLP0GM6sYN-AwygO-o-aPNKtDsj4`
- Aba `Solicitações`, cabeçalho na linha 1. As linhas **não** estão em ordem de ID: localize sempre pela coluna A.

| Col | Campo | Quem escreve |
|---|---|---|
| A | ID | script da planilha |
| B | Data de solicitação | script |
| C | Tipo (Erro / Sugestão de melhoria / Evolução) | autor |
| D | Prioridade (Urgente / Alta / Média / Baixa) | autor |
| E | Módulo/Tela | autor |
| F | Título | autor |
| G | Descrição | autor |
| H | Autor | autor |
| I | Status (público) | AUDIN / desenvolvedor — **nunca escreva** |
| J | Retorno do Dev (público) | desenvolvedor — **nunca escreva** |
| K | Observações / Origem | autor |
| L | Imagem | script (anexo na aba `Anexos`, base64 em partes) |
| M | AVALIAÇÃO ERIKA (`ERIKA OK`, `VER COM AUTOR`…) | AUDIN — **nunca escreva** |
| **N** | **Status Dev** | agentes |
| **O** | **Ordem na fila** | agente 1 |
| **P** | **Complexidade** (P / M / G) | agente 1 |
| **Q** | **Tipo (triagem)** | agente 1 |
| **R** | **Parecer da triagem** | agente 1 |
| **S** | **Data da triagem** | agente 1 |

As colunas N a S são do processo de desenvolvimento. Se o cabeçalho N1:S1 não existir, crie-o (com a confirmação do passo 6).

Não leia a aba `Anexos` inteira: ela tem imagens em base64 e estoura o limite de resposta. Para saber se há anexo, basta a coluna L ou `Anexos!A:C`.

### Status Dev (coluna N), usado por todos os agentes

| Valor | Quem põe | Significado |
|---|---|---|
| `Triada` | agente 1 | Pronta para o agente 2 (análise) |
| `Aguardando AUDIN` | agente 1 | Na fila, mas a avaliação da AUDIN (coluna M) não é `ERIKA OK` |
| `Precisa esclarecer` | agente 1 | Descrição insuficiente para analisar; a pergunta vai no parecer |
| `Fora da fila` | agente 1 | Não entra nos grupos de prioridade desta triagem |
| `Em análise` / `Aguardando aval` | agente 2 | |
| `Aprovada` | desenvolvedor | Aval para implementar |
| `Em implementação` / `Em revisão` | agente 3 | |
| `Pronta p/ produção` / `Em produção` | agente 4 | |

**Não sobrescreva** a coluna N quando ela já tiver um valor de agente 2 em diante (`Em análise` ou posterior): a solicitação já saiu da triagem. Nesse caso só atualize a coluna O (ordem).

## Passos

### 1. Ler

Leia `Solicitações!A1:S` e guarde o número da linha de cada ID. Leia `Configuração!A1:E` para os valores válidos de Tipo, Prioridade, Status e Módulo.

### 2. Filtrar

Elegíveis: Status (coluna I) igual a `Aberto` ou `Aguardando avaliação`. Ignore as demais (Em desenvolvimento, Feito – aguardando teste, Concluído, Não será feito). Se vierem IDs como argumento, restrinja a eles.

### 3. Ordenar (regra fixa, não use julgamento aqui)

Use a **Prioridade e o Tipo informados pelo autor** (colunas C e D):

| Grupo | Critério |
|---|---|
| 1 | Erro com prioridade Urgente ou Alta |
| 2 | Erro com prioridade Média ou Baixa |
| 3 | Sugestão de melhoria com prioridade Urgente ou Alta |
| — | Todo o resto: `Fora da fila` (Evolução de qualquer prioridade; Sugestão de melhoria Média ou Baixa) |

Dentro do grupo: Urgente antes de Alta, Média antes de Baixa; empate pelo **menor ID** (mais antigo). A coluna O recebe a posição 1, 2, 3… só para os grupos 1 a 3; `Fora da fila` fica com O vazio.

Se a prioridade estiver vazia, trate como Baixa e diga isso no parecer. Uma Evolução Urgente fica fora da fila pela regra, mas **destaque-a no resumo** para o desenvolvedor decidir.

### 4. Classificar (aqui entra o julgamento)

Para cada elegível:

**Tipo (triagem), coluna Q.** É o tipo real, que pode diferir do informado. A ordem continua pela coluna C; a divergência vai no resumo para o desenvolvedor decidir.
- Erro: o sistema faz diferente do que já foi especificado ou funcionava antes.
- Sugestão de melhoria: ajuste em algo que existe.
- Evolução: recurso que não existe hoje (ex.: "botão X não funciona" quando o botão não existe).

**Complexidade, coluna P.** Faça uma busca rápida no código (Grep e Glob em `frontend/src` e `backend/src/main/java/sisaudin`) pelo módulo, pela tela e pelos termos do título. Gaste poucos minutos por item: é estimativa, não análise.
- **P**: uma camada só, poucos arquivos, sem banco (texto, rótulo, estilo, validação simples).
- **M**: front e back, ou regra de negócio de um documento, sem mudança de esquema.
- **G**: qualquer um destes:
  - mudança no banco;
  - vários documentos ou módulos;
  - geração de PDF (margens e ABNT duplicados entre front e back);
  - chaves de anexo;
  - permissões e login;
  - numeração (RAI/REAI, Planejamento, Reunião);
  - requisito ainda indefinido.

Leia o `CLAUDE.md` da raiz para as regras de domínio que pesam na estimativa.

**Status Dev, coluna N.** Aplique na ordem; o primeiro critério que valer decide:
1. Fora dos grupos 1 a 3: `Fora da fila`.
2. Coluna M diferente de `ERIKA OK`: `Aguardando AUDIN`.
3. Não dá para saber o que fazer ou onde (ex.: "corrigir o cadastro", sem passos): `Precisa esclarecer`.
4. Senão: `Triada`.

**Parecer, coluna R.** Uma ou duas frases para o agente 2:
- onde provavelmente está o problema (arquivo ou área);
- a dúvida principal;
- possível duplicata ou grupo. Ex.: os itens de histórico de alterações 53, 56, 67 e 68; cite os IDs.

Não escreva solução.

**Data, coluna S**: data de hoje (dd/mm/aaaa).

### 5. Mostrar ao desenvolvedor

Apresente, nesta ordem:
1. Tabela da fila (grupos 1 a 3): Ordem, ID, Tipo, Prioridade, Módulo, Título curto, Complexidade, Status Dev.
2. Alertas:
   - tipo divergente;
   - Evolução Urgente ou Alta fora da fila;
   - possíveis duplicatas ou grupos;
   - `Precisa esclarecer`, com a pergunta para o autor;
   - itens `Aguardando AUDIN`.
3. Contagem dos `Fora da fila` por tipo e prioridade (sem listar um a um, a menos que peçam).
4. Recomendação das próximas 1 a 3 solicitações para o agente 2. São as primeiras `Triada` da fila, preferindo, no mesmo grupo, a de complexidade menor quando a diferença de prioridade for nenhuma.

Com `simular`, pare aqui.

### 6. Confirmar e gravar

Peça confirmação explícita antes de gravar. Depois:

1. Releia a coluna A (`Solicitações!A:A`) e confira se cada ID continua na mesma linha. Se mudou, refaça o mapeamento. Alguém pode ter ordenado a planilha ou inserido linhas.
2. Se N1:S1 estiver vazio, grave o cabeçalho: `Status Dev`, `Ordem na fila`, `Complexidade`, `Tipo (triagem)`, `Parecer da triagem`, `Data da triagem`.
3. Grave N:S linha a linha (`Solicitações!N{linha}:S{linha}`) só nas linhas triadas. Respeite a regra de não sobrescrever um Status Dev de agente 2 em diante.
4. Apague a ordem (coluna O) de elegíveis que deixaram de ser (Status mudou para Concluído etc.). Não mexa no resto da linha.

### 7. Registrar no repositório

Para cada solicitação gravada como `Triada`, crie ou atualize `docs/solicitacoes/SOL-<ID>/01-triagem.md`:

```markdown
# SOL-<ID> — <Título>

- Tipo informado / triagem: <C> / <Q>
- Prioridade: <D> — Grupo <1|2|3>, ordem <O>
- Módulo/Tela: <E>
- Autor: <H> · Data: <B>
- Complexidade estimada: <P>
- Anexo: <sim (nome do arquivo, aba Anexos) | não>

## Descrição (como registrada)
<G>

## Observações / origem
<K>

## Parecer da triagem
<R>

## Pontos de partida no código
- <arquivos encontrados na busca do passo 4>
```

Termine com um resumo curto: quantas gravadas por Status Dev e as próximas recomendadas para `/analisar`.

## Limites

- Não escreva nas colunas A a M nem nas outras abas.
- Não mude Tipo nem Prioridade do autor: a divergência vai em Q e no resumo.
- Não ponha nomes de autores, nem textos das solicitações, em lugar nenhum além da planilha e de `docs/solicitacoes/`.
- Se a planilha não abrir (conector do Google Sheets desconectado), pare e diga isso. Não tente outro caminho.
