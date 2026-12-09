# Textos padrão do RAI/REAI: impacto e plano

Base: a lista de textos em [textos-padrao-rai-reai.md](textos-padrao-rai-reai.md) e as decisões de 09/12/2026 registradas nela.

## 1. Como está hoje

### Criação do RAI-P/REAI-P

- A tela pede o relatório do item (`GET /api/relatorios-preliminar/item/{id}`). Se não existe, o backend cria em `RelatorioPreliminarService.criarParaItemTrabalho` (linhas 63-93).
- A tela troca todo o seu conteúdo inicial pelo que veio do servidor (`RelatorioPreliminar.jsx:857-871`). Os textos provisórios do `useState` não chegam a ser gravados; em relatório novo, os campos de texto ficam vazios.
- Existe um segundo caminho, `POST /api/relatorios-preliminar` (`createEmpty`), usado só quando a busca pelo item falha. Ele cria um relatório sem item.

### O que a criação já copia hoje (sem marcadores)

| Campo do relatório | De onde vem | Observação |
|---|---|---|
| `planObjetivo` (2.1) | `itemTrabalho.objetivoAuditoria` | Texto puro, sem a frase de abertura. |
| `planRiscos` (2.2) | `planejamento.principaisRiscos` | Campo livre do Planejamento. Os riscos das questões (cadastro `tipo_risco`) não são usados. |
| `planEscopo` (2.3) | `planejamento.escopo` | |
| `planCriterios` (2.5) | `planejamento.criterioUniversoAmostral` | **Mapeamento errado**: é o critério do universo amostral, não os critérios legais e de referência. Pertence à 2.7. |
| `planAmostra` (2.7) | `planejamento.amostra` | |

- Só vale o primeiro Planejamento do item (`planejamentos.get(0)`).
- A cópia acontece uma vez, na criação. Se o Planejamento for criado ou mudar depois, o relatório não recebe nada.
- Os procedimentos (2.6) não vêm de lugar nenhum, embora as questões do Planejamento tenham as técnicas (`planejamento_questao_tecnica`).
- A Matriz de Achados não passa nada para o relatório. As constatações são escritas à mão.

### Final

O Final copia do Preliminar todos os textos na criação (`RelatorioFinalService.java:88-167`) e não consulta o item nem o Planejamento. Os reportes de manifestação e posicionamento são criados na tela do Final com "Insira a manifestação aqui..." (`RelatorioFinal.jsx:1394`).

### Prévia e PDF

O PDF é a prévia enviada ao servidor com o CSS da página (`gerarPdfServidor`). Qualquer destaque feito na prévia com classe CSS aparece no PDF sem mudança no backend. Cada tela de relatório tem cerca de 20 pontos de `dangerouslySetInnerHTML` (21 no Preliminar e 23 no Final).

## 2. Impacto

| Área | Arquivo | Mudança |
|---|---|---|
| Textos padrão | novo `backend/.../service/cadastroBasico/TextosPadraoRelatorio.java` | Textos do modelo e preenchimento dos marcadores. |
| Criação do RAI-P | `RelatorioPreliminarService.criarParaItemTrabalho` | Passa a gravar os textos padrão. Corrige o mapeamento da 2.5. |
| Criação sem item | `RelatorioPreliminarService.createEmpty` | Recebe os textos padrão com todos os marcadores em aberto (não há item para preencher). |
| Reportes do Final | `RelatorioFinal.jsx:1394` | Texto padrão por tipo (manifestação ou posicionamento). |
| Destaque dos marcadores | novo `frontend/src/utils/marcadores.js` e `src/styles/documento.css` | Função que marca `[...]` e classe CSS. |
| Prévia | `RelatorioPreliminar.jsx` e `RelatorioFinal.jsx` | Destaque nos ~44 pontos de HTML e aviso antes do PDF. |
| Texto provisório | `RelatorioPreliminar.jsx:441,455`, `RelatorioFinal.jsx:442` | Estado inicial passa a `''` (limpeza, sem efeito para o usuário). |
| Documentação | `CLAUDE.md`, `frontend/CLAUDE.md`, `src/data/versoes.js`, `docs/HISTORICO-ENTREGAS.md` | Regras novas e nota da versão. |

Fica fora do escopo:
- `RelatorioPreliminar copy.jsx`: é uma cópia e não deve ser editada.
- As telas de NA, Nota Técnica e Parecer, que usam o mesmo texto provisório; ele também não é gravado nelas.
- A entidade e o banco: não há campo novo.

### O que muda para os relatórios já gravados (decisão 5)

Os textos padrão só entram na criação, então os relatórios gravados não mudam. Dois pontos atingem os relatórios antigos mesmo assim, porque estão no desenho da prévia e não no texto gravado. Cada um precisa de decisão:

1. **Frase da prévia quando o texto inicial das informações ou das constatações está vazio** ("Abaixo são detalhadas…"). Se for trocada pela frase do modelo, o PDF dos relatórios antigos muda. **Recomendação: manter.** Os relatórios novos já vêm com o campo preenchido, então a frase não aparece neles.
2. **Assinaturas**: o título "Responsáveis por este Relatório de Auditoria:" e a frase de aprovação do gerente. Se entrarem, valem também para os antigos quando o PDF for gerado de novo. **Recomendação: fazer numa entrega separada**, se for desejado.

Destacar marcadores não altera relatório antigo: eles não têm `[...]` gravado, a não ser que o auditor tenha digitado colchetes (ver 3.3).

## 3. Decisões técnicas propostas

### 3.1 Onde ficam os textos

Os textos ficam no backend, numa classe só (`TextosPadraoRelatorio`), aplicados em `criarParaItemTrabalho`. O Final herda do Preliminar e não precisa de outro ponto. O Final ainda tem o caminho `createEmpty` sem Preliminar; ele recebe os mesmos textos padrão, sem preencher.

### 3.2 Preenchimento dos marcadores: cópia na criação

Há três opções:

| Opção | Como funciona | Problema |
|---|---|---|
| A. Cópia na criação | O backend troca o marcador pelo valor uma vez. | O texto fica desatualizado se o item mudar depois. |
| B. Marcador vivo | O texto guarda `{{item.objetoAuditado}}` e a prévia resolve. | O relatório emitido muda quando alguém edita o item. Não serve para documento de auditoria, que deve ficar fixo depois de emitido. |
| C. Cópia na criação com conferência | Como A, e a tela avisa quando o dado mudou na origem. | Exige guardar o valor usado em cada marcador (campo novo ou tabela). |

**Decidido: opção A.** O aviso de conferência ficou fora desta entrega (decisão 3 da seção 5). O texto abaixo registra a análise.
- O texto é do auditor depois de criado. O sistema não reescreve o que ele editou.
- A capa já mostra os dados do item ao vivo (`RelatorioPreliminar.jsx:2514-2527`). A introdução usa uma cópia. Essa divergência existe hoje com o objetivo (2.1) e passa a existir com a introdução.
- A conferência mínima, sem campo novo: depois da criação, a tela mostra um aviso quando o texto da introdução não contém o número atual do item (`[ano]/[nº]`) ou o objeto auditado atual. É só um aviso; o auditor corrige à mão. Se for pouco, a opção C completa entra na etapa 3.

**Marcadores preenchidos na criação** (fonte já disponível em `criarParaItemTrabalho`):

| Marcador | Fonte | Se não houver dado |
|---|---|---|
| `[ano]/[nº do item]` | `itemTrabalho.anoReferencia`, `numeroReferencia` (com dois dígitos) | O marcador fica. |
| `PAINT` ou `Extra PAINT` | `tipoItem`, a mesma regra do RAI/REAI (`DocumentoNumeroService.tipoRelatorioDoItem`) | Sempre há (sem tipo, o relatório não é criado). |
| `[macroprocesso]` | `itemTrabalho.macroprocesso.nome` | O marcador fica. |
| `[objeto auditado]` | `itemTrabalho.objetoAuditado` | O marcador fica. |
| `[objetivo da auditoria]` (2.1) | `itemTrabalho.objetivoAuditoria` | O marcador fica. |
| `[gerência(s) destinatária(s)]` (considerações) | Gerências do item | O marcador fica. As gerências do relatório são escolhidas depois da criação, então o texto pode ficar diferente delas. Por isso a recomendação é **não preencher** e deixar o marcador. |
| `[data]` da RBCS (reporte do Final) | Não há data estruturada na `ReuniaoBuscaConjunta` (só `nome`, `descricao` e `conteudo`) | O marcador fica. |

Os valores precisam ser escapados como HTML antes de entrar no texto (o objeto auditado pode ter `<` ou `&`).

### 3.3 Formato do marcador e destaque

- Formato: texto entre colchetes simples, `[...]`, como no modelo (as partes em vermelho). Não precisa de marcação especial no HTML, e o `RichTextEditor` não remove nada.
- Detecção: uma expressão sobre o texto, fora das tags, para `[` + 3 ou mais caracteres sem colchete + `]`.
- Risco: colchetes digitados de propósito (como "[sic]" ou uma citação "[1]") também ficam destacados. É só destaque visual e aviso; não impede nada. Se incomodar, a alternativa é limitar a detecção à lista de marcadores dos modelos, mas aí um marcador editado pela metade deixa de ser destacado.
- Na prévia e no PDF, uma classe `marcador-pendente` no `documento.css`: fundo amarelo e texto vermelho, para lembrar o vermelho do modelo Word.
- Antes de gerar o PDF, a tela conta os marcadores e pergunta: "Há N marcadores não substituídos (destacados em amarelo). Gerar mesmo assim?". O PDF sai com o destaque, conforme a decisão 4.
- No editor: opcional nesta entrega. O texto entre colchetes já é visível.

### 3.4 Integração com o Planejamento e a Matriz (decisão 2)

Nesta entrega, os campos 2.2 a 2.7 recebem só a frase de abertura e os marcadores, e a cópia que existe hoje é ajustada assim:

| Campo | Hoje | Proposta nesta entrega |
|---|---|---|
| 2.1 Objetivo | Texto do item, sem abertura | Abertura + objetivo do item no marcador. |
| 2.2 Riscos | `principaisRiscos` | Abertura + `principaisRiscos` se houver; senão, a lista de marcadores. |
| 2.3 Escopo | `escopo` | `escopo` se houver; senão, marcador. |
| 2.5 Critérios | `criterioUniversoAmostral` (errado) | Abertura + marcadores. **Deixa de copiar** o critério amostral. |
| 2.6 Procedimentos | nada | Abertura + marcadores. |
| 2.7 Amostra | `amostra` | Abertura + `amostra` se houver (ou marcador) + frase fixa sobre os papéis de trabalho. |

Isso mantém o que já funciona e só corrige a 2.5 (decidido em 09/12).

Etapa futura (integração completa), no mesmo padrão da Matriz (`importar-planejamento`): um botão **"Importar do Planejamento"** na seção 2 do RAI-P, com confirmação antes de substituir o texto. Ele monta:
- 2.2 com os riscos das questões (`planejamento_questao_tipo_risco`), sem repetir;
- 2.5 com os critérios das questões;
- 2.6 com as técnicas das questões (`planejamento_questao_tecnica`);
- 2.3 e 2.7 com o escopo e a amostra.

Um botão "Importar da Matriz" no capítulo 4 cria constatações a partir dos fatos.

Importar sob pedido resolve a questão das atualizações: o auditor escolhe quando trazer o dado, e o texto não muda sozinho depois de emitido. Essa etapa precisa de análise própria, principalmente para decidir o que fazer com os anexos das questões e dos fatos e com item que tem mais de um Planejamento.

## 4. Plano de atualização

### Etapa 1: textos padrão na criação (backend)

1. Criar `TextosPadraoRelatorio` com os textos da lista (introdução, `planTextoInicial`, 2.1 a 2.7, `preliminaresTextoInicial`, `constatacoesTextoInicial` e considerações) e o método `preencher(item, ehEspecial)`.
2. Em `criarParaItemTrabalho`, gravar os textos padrão e aplicar a cópia do Planejamento conforme a tabela da seção 3.4, corrigindo a 2.5.
3. Em `createEmpty`, gravar os textos padrão sem preenchimento (no Preliminar e, se aplicável, no Final).
4. Teste: com o backend em outra porta, criar um RAI-P para um item PAINT e um REAI-P para um item EXTRA, com e sem Planejamento, e com o item sem macroprocesso. Conferir os textos e os marcadores restantes.

### Etapa 2: prévia, PDF e Final (frontend)

1. `utils/marcadores.js`: `destacarMarcadores(html)` (envolve `[...]` em `<span class="marcador-pendente">`, só no texto, fora das tags) e `contarMarcadores(html)`.
2. `documento.css`: a classe `marcador-pendente`.
3. `RelatorioPreliminar.jsx` e `RelatorioFinal.jsx`: aplicar `destacarMarcadores` nos pontos de HTML da prévia (introdução, planejamento, informações, constatações, recomendações, considerações e anexos de texto) e mostrar o aviso antes do `gerarPdfServidor`.
4. `RelatorioFinal.jsx:1394`: texto padrão do reporte conforme o tipo.
5. Estado inicial de `introducao` e `consideracoes` passa a `''` nas duas telas.
6. Teste: prévia, PDF no servidor, prévia em janela separada (`docDaPrevia`), criação do Final a partir do Preliminar, e um relatório antigo (não deve mudar nada).

### Etapa 3 (futura): integração com o Planejamento e a Matriz

Análise própria, conforme a seção 3.4.

### Documentação e entrega

- `CLAUDE.md`, na seção RAI e REAI: onde ficam os textos padrão, o formato do marcador e a regra de cópia só na criação.
- `frontend/CLAUDE.md`: novo conteúdo HTML na prévia do relatório passa por `destacarMarcadores`.
- `src/data/versoes.js`: nota no início, escrita para quem usa o sistema.
- `docs/HISTORICO-ENTREGAS.md`: a entrega.
- Trabalho no ramo `patch-pdf-documentos`; vai para o `main` só depois de aprovado nos testes.

## 5. Decisões (09/12/2026)

1. A cópia do Planejamento (escopo, amostra, riscos) continua junto com a frase de abertura. A 2.5 é corrigida: deixa de receber o critério do universo amostral.
2. A gerência destinatária não é preenchida nas considerações; o marcador fica.
3. O aviso de conferência fica **fora desta entrega**. Motivos:
   - A comparação pelo texto dá alarme falso quando o auditor reescreve a introdução. Para comparar direito, é preciso guardar o valor usado em cada marcador (opção C completa), o que exige campo novo.
   - A capa já mostra os dados atuais do item, e a revisão do relatório pega a diferença.
   - O assunto volta na etapa 3, junto com a importação sob pedido, que resolve as atualizações do Planejamento e da Matriz.
4. A detecção vale para qualquer `[...]`.
5. A frase atual da prévia para textos iniciais vazios fica como está, para não mudar relatórios antigos.
6. O ajuste das assinaturas (título e aprovação do gerente) fica para uma entrega separada.
