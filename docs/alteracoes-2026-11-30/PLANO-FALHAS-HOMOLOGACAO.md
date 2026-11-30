# Falhas da homologação da 2026.11.2: diagnóstico e plano

Data: 30/11/2026. Casos reprovados no `TESTES-SISTEMA.html`: PDF-08, PDF-16, PDF-18 e EXC-05. Todas as correções vão no ramo `patch-pdf-documentos`, como commits novos, e os casos afetados são repetidos na homologação.

> **Aplicado em 30/11.** Decisões da área:
> - **D1:** os arquivos do anexo de texto aparecem listados abaixo do texto, com o nome do arquivo e o formato; o título do anexo fica no cabeçalho.
> - **D2:** criar as telas de Reunião e Visita Técnica no padrão da OS.
> - **PDF-18:** a falha foi a do anexo (só o título; a ordem de serviço e o documento anexados não eram listados).
>
> **Testado numa cópia do banco local, apagada ao fim:**
> - PDF do RAI-P: a quebra levou o texto para a página seguinte; o anexo de texto listou um PDF e um Word.
> - Parecer: o arquivo gravado como `'Parecer'` apareceu.
> - Reunião e Visita pela API: criar, numerar 1 e 2 no ano, atualizar preservando o número, buscar por item e excluir.
> - Reunião e Visita pela tela: criar pelo endereço do menu (um registro só), salvar digitando, janela e PDF.
>
> Os casos PDF-08, PDF-11, PDF-16 e EXC-05 do `TESTES-SISTEMA.html` foram atualizados, e foi criado o REG-01.

## Resumo

| Caso | Causa | Desde | Correção | Tamanho |
|---|---|---|---|---|
| PDF-08 quebra de página | A regra que esconde parágrafos vazios (19/11) também esconde o marcador da quebra | 19/11 (efeito colateral) | Uma linha no `documento.css` | pequeno |
| PDF-16 / PDF-18 anexo só com título | Anexo do tipo "texto" (o padrão) aceita arquivos, mas a prévia só mostra o texto; no Parecer, os arquivos são gravados e buscados com nomes diferentes | antigo | Listar os arquivos também nos anexos de texto; alinhar o nome do documento no Parecer e na Nota Técnica | médio |
| PDF-18 imagens antigas | A informação do teste fala de anexos; falta confirmar se as imagens falharam | — | Confirmar com a área (abaixo) | — |
| EXC-05 Reunião e Visita | Não existe tela de Reunião nem de Visita: "Criar Documento" leva a uma página inexistente | sempre | Decisão da área: criar as telas ou tirar as opções do menu | médio ou pequeno |

## 1. PDF-08: quebra de página não funciona

**Causa.** O botão "Quebra Pág." insere `<div class="quebra-pagina"></div>`, que é uma `div` **vazia**. Em 19/11, para acabar com as linhas em branco usadas antes como espaço entre parágrafos, o `documento.css` passou a esconder toda `div` vazia do texto:

```css
html body .documento.documento .texto-comum > div:empty { display: none !important; }
```

A regra esconde também o marcador da quebra, que some da prévia e do PDF. No editor ele continua aparecendo, porque o editor não usa essa regra.

**Correção.** Excluir o marcador da regra: `> div:empty:not(.quebra-pagina)`.

**Conferir.** Quebra num RAI-P, num RAI-F e numa OS. No RAI-F e nas notas, a página da prévia é um contêiner flex na impressão. Se a quebra não funcionar dentro dele, passar `.page` para `display: block` na impressão, no `documento.css`, como já é no RAI-P.

## 2. PDF-16 e PDF-18: o anexo mostra só o título

**Causas encontradas no código** (as três valem para os anexos adicionais "Anexo A, B..."):

1. **Anexo de texto com arquivos.** Todo anexo novo nasce do tipo **"Conteúdo Digitado (Texto)"**. Nesse tipo, o formulário mostra o editor **e** o botão "Anexos (N)" para enviar arquivos. Mas a prévia e o PDF de um anexo de texto mostram só o texto: os arquivos enviados ali nunca aparecem. Se o texto foi apagado, sobra só o título, como foi relatado. Isso vale para o RAI-P, RAI-F, NA-P, NA-F, Nota Técnica e Parecer.
2. **Parecer.** Os arquivos são gravados com `documento = 'Parecer'` e buscados com `documento = 'Parecer de Auditoria'`. A busca nunca os encontra: depois de recarregar, os arquivos do Parecer somem do formulário, da prévia e do PDF, tanto os papéis de trabalho quanto os anexos.
3. **Nota Técnica.** Os arquivos são gravados como `'Nota Técnica'`, com acento, e buscados como `'Nota Tecnica'`, sem acento. No banco local a comparação ignora acentos (`utf8mb4_0900_ai_ci`) e funciona. Se o banco da homologação ou da produção usar outra collation, a Nota Técnica tem o mesmo problema do Parecer.

**Correção proposta:**
- **2.1** Nos anexos de texto, mostrar na prévia e no PDF, abaixo do texto, a lista dos arquivos enviados (nome e formato; imagens inteiras), como já é nos anexos do tipo arquivo. Alternativa: tirar o botão "Anexos" dos anexos de texto. Ver a decisão **D1**.
- **2.2** Parecer: buscar com `documento=Parecer`, o mesmo nome usado na gravação.
- **2.3** Nota Técnica: buscar com `documento=Nota Técnica`, com acento, igual à gravação. Assim funciona com qualquer collation.

**Consultas na homologação e na produção, antes, só de leitura:**

```sql
-- collation da coluna (ai = ignora acento; as/bin = não ignora)
SELECT collation_name FROM information_schema.columns
 WHERE table_schema = DATABASE() AND table_name = 'anexo_documento' AND column_name = 'documento';

-- nomes de documento gravados nos anexos (para não deixar arquivo para trás)
SELECT documento, COUNT(*) FROM anexo_documento GROUP BY documento;

-- anexos adicionais de texto que têm arquivos (os que hoje não aparecem)
SELECT a.documento, a.item_trabalho_id, a.secao, a.file_name
  FROM anexo_documento a
 WHERE a.secao REGEXP '^Anexo [A-Z]+$'
 ORDER BY a.item_trabalho_id, a.secao;
```

Se aparecer `Parecer de Auditoria` na segunda consulta, a correção 2.2 busca pelos dois nomes.

## 3. PDF-18: imagens antigas

A observação registrada no PDF-18 descreve o problema dos anexos (seção 2), não o das imagens. **Falta confirmar** se as imagens antigas apareceram no formulário, na prévia e no PDF. Se não apareceram, conferir nesta ordem:
- o log da subida tem as 2 linhas `[ImagensDocumentoMigration]`, e não sobrou texto com `data:image` (consulta da seção 5 do checklist);
- a pasta `uploads/imagens` existe na pasta de trabalho do backend, com os arquivos;
- o nginx repassa `/uploads` ao backend: abrir `http://ENDERECO/uploads/imagens/<arquivo>` direto no navegador.

## 4. EXC-05: erro ao criar Reunião e Visita

**Causa.** Não existem telas de Reunião nem de Visita no front:
- "Criar Documento > Reunião" vai para `/reuniao?itemTrabalhoId=…`, e "Visita" para `/visita?…`. Nenhuma das duas rotas existe, e o sistema mostra a página de "não encontrado".
- As rotas `/reunioes/novo` e `/visitas/novo` abrem a página genérica de cadastro sem dizer qual cadastro, e também não funcionam.
- O backend tem as entidades e as rotas (`/api/reunioes`, `/api/visitas`: título, tipo de reunião ou local, texto). Mas a busca por item usa `findByItemTrabalhoId`, que falha em tempo de execução (armadilha conhecida do `CLAUDE.md`).
- No banco local há **0** reuniões e **0** visitas. A funcionalidade nunca foi usada.

Não é efeito das entregas de 18/11 a 25/11: o EXC-05 (de 22/10) partiu do princípio de que dava para criar as duas.

**Correção:** depende da decisão **D2**:
- **(a) Criar as telas** de Reunião e de Visita, simples: item, data, título, tipo de reunião ou local, texto com o editor, papéis de trabalho, prévia e PDF no padrão da OS. Corrigir as consultas por item (`findByItemTrabalho_Id`). Tamanho médio: duas telas novas, sem tabela nova (as tabelas já existem).
- **(b) Tirar Reunião e Visita** do menu "Criar Documento" e da lista de documentos do item, e retirar o EXC-05. Pequeno.

## 5. Documentação e testes

- `TESTES-SISTEMA.html`:
  - **PDF-11:** trocar "margem esquerda maior (3 cm) que a direita (2 cm)" por "margens de 1,5 cm dos dois lados" (decisão de 26/11).
  - **PDF-08:** incluir RAI-F e OS.
  - **PDF-16:** separar "anexo do tipo arquivo" de "anexo de texto com arquivos", e incluir o Parecer com recarga da página.
  - **EXC-05:** conforme D2.
- `versoes.js`: as correções acima na entrada da 2026.11.2.
- `CLAUDE.md`: a regra do `div:empty` com a exceção da quebra, e o nome do documento nos anexos (gravação e busca iguais).

## Decisões da área

- **D1.** No anexo de texto, os arquivos enviados aparecem no documento, abaixo do texto (recomendado: é o que o botão "Anexos" dá a entender), ou o botão sai do anexo de texto?
- **D2.** Reunião e Visita: criar as telas (a) ou tirar do menu (b)?
- **Confirmar:** em que documento foi feito o PDF-18, de que tipo era o anexo (texto ou arquivo) e se as imagens antigas apareceram.

## Ordem sugerida

1. PDF-08 e as correções 2.2 e 2.3: pequenas, sem decisão pendente.
2. A correção 2.1, depois da D1.
3. EXC-05, depois da D2.
4. Testes locais (PDF pelo servidor, como em 25/11), documentação, commit no `patch-pdf-documentos` e nova rodada na homologação dos casos PDF-08, PDF-11, PDF-16, PDF-18 e EXC-05.
