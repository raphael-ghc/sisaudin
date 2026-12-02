# Correção 02/12/2026: parágrafos, recuo e palavra longa no Planejamento

Falhas encontradas na homologação da versão 2026.11.2. Mesma versão; só front; sem mudança de banco nem de backend.

## Falhas relatadas

1. Planejamento, "VII. Amostra Selecionada": palavra longa passava da margem direita na prévia e no PDF (nos outros campos já estava corrigido em 25/11).
2. Espaço entre parágrafos diferente entre o editor e o PDF, e a primeira linha do campo diferente das outras (sem recuo).
3. Pedido da área: o recuo de primeira linha deixa de ser automático em todos os documentos; quem edita coloca se quiser.

## Causas

- **Palavra longa (1):** a seção VII é uma grade `grid-cols-[200px_1fr]`. A coluna `1fr` não fica mais estreita que a maior palavra (largura mínima automática), e o `overflow-wrap: break-word` de 25/11 não muda esse cálculo. A seção VI (`inline-block`) tinha o mesmo problema. Os campos da VII também não tinham a classe `texto-comum`.
- **Parágrafos (2):** quando a primeira linha é digitada num campo vazio, o Chrome a deixa solta (fora de `<p>`). Os Enters dados depois no meio do texto passam a criar `<p>` **dentro** de `<p>`. HTML do campo Orçamento do teste:

  ```
  texto<p>ddd<p>ddd<p>dfff</p><p>ffff</p><p>asdf</p></p></p>
  ```

  No editor, só o primeiro `<p>` é filho direto: os de dentro ficam sem os 1,5 de espaço e herdam o recuo. Na prévia, o HTML salvo é lido de novo e o navegador desfaz o aninhamento: todos ganham o espaço, menos o primeiro `<p>` (o texto solto antes dele não é parágrafo). Além disso, a prévia escondia linhas em branco (`<p><br></p>`) e o editor não.

## Decisões (02/12)

- Recuo de primeira linha: não automático. Botão no editor grava `style="text-indent:1.25cm"` no parágrafo.
- Espaçamento: **opção A** — 1,5 linha automático entre parágrafos (decisão de 19/11 mantida) e linha em branco digitada aparece na prévia e no PDF como no editor (antes era escondida). Opção B, descartada: sem espaço automático, só linhas em branco.
- Notas introdutórias fixas (RAI, NA e Nota Técnica, `textIndent: 40px` no código) ficam como estão.

## O que mudou

| Arquivo | Mudança |
|---|---|
| `frontend/src/components/RichTextEditor.jsx` | `normalizarParagrafos`: ao carregar e a cada digitação (fora da composição de acentos), texto solto no nível de cima vai para `<p>` e `<p>` aninhado sai para depois do de fora, com o cursor preservado. Botão "Recuo da primeira linha" (liga/desliga no parágrafo do cursor ou nos selecionados). Regra de recuo automático retirada do `<style>`. |
| `frontend/src/styles/documento.css` | Retirados o recuo automático e `--doc-recuo`. Só `p`/`div` sem nada dentro (`:empty`) são escondidos; `<p><br></p>` aparece. `min-width: 0` nas células de `.grid` da prévia. |
| `frontend/src/pages/Planejamento.jsx` | VII: `minmax(0,1fr)` e `texto-comum` nos quatro campos. VI: grade igual à VII no lugar do `inline-block`, com `texto-comum`. |
| `frontend/src/pages/Nota.jsx` | Recuo retirado do `<style>` da impressão antiga. |
| `frontend/src/data/versoes.js` | Itens da 2026.11.2 (grupo "Espaçamento e padrões da ABNT") atualizados. |
| `frontend/CLAUDE.md` | Regras de recuo, linha em branco, normalização e grades. |
| `docs/alteracoes-2026-10-27/TESTES-SISTEMA.html` | PDF-05, PDF-11 e PDF-12 atualizados; PDF-19 novo. |
| `docs/alteracoes-2026-11-25/CASOS-TESTE-2026.11.2.md`, `REGRAS-NEGOCIO-2026.11.2.md`, `REQUISITOS-2026.11.2.md` | RN-10, RF-09, RF-14 e RF-18 atualizados; PDF-05, PDF-11 e PDF-12 revistos; PDF-19 novo. |
| `docs/HISTORICO-ENTREGAS.md` | Entrada desta correção. |
| `docs/alteracoes-2026-11-25/CHECKLIST-2026.11.2.html` | PDF-01 a PDF-19, item das correções de 02/12, aviso à área sobre o recuo, contagem do build (5) e correção do comando de contagem (contava menos que o certo). |

## Efeitos em documentos existentes

- Nada muda no banco. Todos os documentos passam a sair sem recuo automático (PDFs já gerados só mudam se forem gerados de novo).
- Documento antigo com linhas em branco entre parágrafos passa a sair com mais espaço (efeito da opção A).
- Documento antigo com a primeira linha solta: o editor corrige ao abrir, mas só grava (e a prévia só muda) quando o campo for editado. Abrir o documento não grava nada.
- Texto colado continua perdendo atributos dos parágrafos (filtro da colagem); o recuo precisa ser ligado de novo.

## Verificação feita (02/12, local)

- `normalizarParagrafos` testada no Chrome headless com 6 casos (estrutura exata do campo Orçamento, texto solto com negrito, texto já correto com recuo/lista/quebra de página, `<p>` dentro de `<span>`, campo só com texto, espaço entre blocos): todos com o resultado esperado e o cursor no mesmo lugar.
- `vite build --mode nginx` sem erro; contagem do checklist = 5.
- **Não testado** no sistema rodando (prévia na tela e PDF do servidor): fica para PDF-05, PDF-11, PDF-12 e PDF-19 na homologação.
