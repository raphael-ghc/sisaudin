# Frontend do Sisaudin

React 19 + Vite, Tailwind, Axios. Telas em `src/pages`, chamadas de API em `src/api`.

## Rodar e gerar

- `npm run dev` (porta 5173), com `.env.development` apontando para `http://localhost:8080`. O Vite repassa `/uploads` ao backend.
- No PowerShell use `npm.cmd`/`npx.cmd` (sem `.cmd` a política de execução bloqueia).
- Homologação (nginx): `npx.cmd vite build --mode nginx` (gera `/api` relativo). JAR unificado: `--mode unificado`. `npm run build` aponta para produção e **não** serve para homologação.
- Endereço da API sempre por `src/api/config.js` (`API_URL`, `API_BASE`). Não escreva a URL de produção no código.

## Telas de documento

- São grandes e muito parecidas entre si: uma mudança em uma costuma ter de ser repetida nas outras.
- Campo novo: no envio da tela, além da entidade e da cópia no serviço do backend. No Planejamento, o `sanitizePayload` monta o envio (campo ausente vira nulo).
- Após criar, a tela troca a URL para `{basePath}/{id}`. O `basePath` é a rota de edição da própria tela (a mesma `rotaEditar` do `FluxoDocumentoService`); não calcule por `location.pathname`.
- A exclusão pela lista de itens (`ItemTrabalhoList`) escolhe a rota pelo campo `tipo` do documento.
- RAI-P, RAI-F, NA-P e NA-F mandam sempre as listas completas; no arrasto entre informação e constatação, e da recomendação para outra constatação, o item vai como novo (`comoItemNovo`).
- Ids dos itens (10/12, `src/utils/idsDocumento.js`): item novo tem id provisório (`Date.now()`), que é a chave do React e não muda. Depois de salvar, `guardarIdsSalvos` põe o id gravado em `serverId` (lido pela posição na resposta); o envio usa `idParaEnvio`. Sem isso, cada salvamento automático apagava e recriava os itens novos. Lista nova de itens nessas telas precisa entrar nos dois.
- Falha ao salvar (automático ou manual) mostra "Erro ao salvar" e um aviso (`falhaAoSalvar`); não volte o status para `idle` no erro.
- Planejamento: o front envia gerências, técnicas e riscos como `[{id}]`.
- Reunião e Visita Técnica: `/reuniao` e `/visita` (`pages/Reuniao.jsx`, `pages/Visita.jsx`), sobre `components/RegistroSimples.jsx`.

## Prévia, CSS e PDF

- O PDF oficial é o "Gerar PDF no Servidor": toda tela chama `gerarPdfServidor` (`src/utils/documentoPdf.js`), que manda o HTML da prévia com todo o CSS da página. Não monte HTML nem CSS à parte na tela.
- Tamanhos, listas, quebras e margens ficam em `src/styles/documento.css` (contêiner da prévia com a classe `documento`). Margens do `@page` iguais às do `PdfGeneratorService`: mude nos dois.
- Espaçamento (variáveis `--doc-*`) está no `documento.css` **e** no `<style>` do `RichTextEditor.jsx`: mude nos dois. Texto com formatação na prévia precisa da classe `texto-comum`.
- Recuo de primeira linha não é automático (02/12): o botão de recuo do editor grava `style="text-indent:1.25cm"` no parágrafo. Não ponha `text-indent` com `!important` em parágrafos, senão o recuo escolhido some.
- Linha em branco (`<p><br></p>`) aparece na prévia e no PDF como no editor. O `documento.css` só esconde `p`/`div` sem nada dentro (`:empty`), exceto `.quebra-pagina`. Marcador novo feito de `div` vazia precisa entrar na exceção.
- O editor mantém os parágrafos lado a lado (`normalizarParagrafos` no `RichTextEditor`): texto solto no nível de cima vai para um `<p>` e `<p>` dentro de `<p>` é desfeito. Sem isso o Enter do Chrome aninha parágrafos, e o editor fica diferente da prévia (o navegador desaninha ao ler o HTML salvo).
- Valor de campo de texto em grade (`grid-cols-[...]`) na prévia: o `documento.css` dá `min-width: 0` às células de `.grid`; sem isso a palavra longa alarga a coluna e passa da folha.
- Plano de Ação (Anexo A do RAI-P/F e da NA-P/F): constatação como "CONSTATAÇÃO 01: título", igual ao resto do documento (não "4.1"). O bloco usa `.plano-acao-constatacao`/`.plano-acao-titulo`, que o `documento.css` mantém junto na quebra de página (título nunca fica sozinho, separado das recomendações).
- Assinaturas (10–14/12): `renderSignature` devolve `inline-block` com classe `assinatura` e margem só **em cima** (`95px 15px 0`: espaço do carimbo do gov.br, ~6 × 2,5 cm, acima da linha de 240 px), nome/cargo/cartão com `line-height: 1.2` e sem margem entre eles, dentro de `.assinaturas-grade` (`text-align: center`, `margin-top: -50px`, que com o `margin-bottom: 50px` do parágrafo deixa 2,5 cm entre o texto e a 1ª linha); o parágrafo antes delas tem `break-after: avoid`. Não diminua os 95 px: o carimbo cobre o texto de cima. Os dois blocos (equipe e aprovação) ficam dentro de `.bloco-assinaturas` com `break-inside: avoid`: juntos na página quando cabem (até 8 auditores + 2 supervisores), quebra entre eles quando não cabem. Não use `display: flex` (o Chromium deixava "Tendo acompanhado…" sozinho numa página) nem `break-after: avoid` no 1º bloco (quando os dois não cabem, o Chromium parte o texto de aprovação ao meio). O Supervisor Técnico assina no 2º bloco, ao lado do Gerente (campo `supervisor`), nunca no da equipe; se for a mesma pessoa do Gerente, só a assinatura de Gerente. RAI-P, NA-P, Nota Técnica e Parecer mostram o cargo do cadastro (`Cargo:` da pessoa); RAI-F, NA-F e `Nota`, o papel passado ao `renderSignature`.
- Páginas da prévia (`.page`) são flex na tela; na impressão o `documento.css` as passa a `display: block` em todas as telas (11/12). Em flex o Chromium deixava páginas em branco no RAI-F e na NA-F (antes do Plano de Ação, entre constatações, depois do sumário). Não volte a usar flex nas `.page` na impressão.
- Título novo no sumário precisa de `id` no corpo (o `.toc-link` aponta para `#id`).
- Marcadores (09/12): no RAI-P/RAI-F, todo HTML da prévia passa por `destacarMarcadores` (`src/utils/marcadores.js`), que marca qualquer `[...]` de 3 ou mais caracteres com `.marcador-pendente` (amarelo, também no PDF). Conteúdo novo na prévia desses relatórios precisa passar por ela. "Gerar PDF" pergunta antes quando há marcador (`confirmarMarcadoresPendentes`).
- Prévia em janela separada (`components/JanelaDocumento.jsx`: `usePreviaEmJanela`, `PreviaDestino`, `BotaoJanela`): com a janela aberta a prévia é desenhada nela (portal); código que procura elementos da prévia usa `previa.docDaPrevia()`, não `document`.
- Imagens no editor: toda imagem base64 vai para `POST /api/imagens`; o texto guarda `/uploads/imagens/...`.

## Anexos (papéis de trabalho)

- O nome do documento (`anexo_documento.documento`) usado na busca tem de ser o mesmo da gravação. Não conte com a collation ignorar acentos.
- As chaves de seção são posicionais (`4.1 - Constatação`, `Recomendação 4.1.1`, `Anexo B`) e compartilhadas entre preliminar e final; os rótulos mostrados ("Constatação 01") são separados. Não renomeie as chaves. Na Nota Técnica e no Parecer o primeiro anexo adicional usa a chave "Anexo B" (letra mostrada A); no Parecer, `'Anexo B'`… e `'5. CONSIDERAÇÕES FINAIS'` ligam arquivos já enviados.
- Anexos adicionais de texto também aceitam arquivos; a prévia os lista com `ListaArquivosAnexo` nas seis telas com anexos adicionais.
- PDF em anexo adicional (14/12, substitui o "só listado" de 19/11): o backend converte cada página em JPEG (`GET /api/anexos/{id}/paginas` e `/paginas/{n}`, cache em `uploads/paginas-pdf/{id}`) e a prévia mostra as imagens com `PaginasPdfAnexo`; o PDF do servidor as recebe embutidas, como as outras imagens. A orientação de cada página vem de `/paginas` (`paisagem`): `PaginasPdfAnexo` marca `.paisagem`/`.retrato` (e `.comeca-paisagem` no contêiner) e o `documento.css` usa as páginas nomeadas `anexo-paisagem`/`anexo-retrato` (17/12); o bloco do anexo nas seis telas precisa da classe `anexo-arquivos` (o seletor `:has` do título junto da 1ª página depende dela). O bloco do tipo "arquivo" na prévia não usa flex (o Chromium pagina mal dentro de flex). No "Visualizar" do `FileAttachmentManager`, o PDF abre por `blob:`: o download vem como `attachment` e com `X-Frame-Options: DENY`, então o `iframe` com o endereço direto fica vazio.
- Os anexos usam `fetch` sem token (importante para o plano de segurança).

## Página de versões

- Menu "Sisaudin": `/sisaudin/versoes` (`src/pages/Versoes.jsx`) e o link Solicitar Mudanças (`URL_SOLICITACOES`; o menu abre `URL_NOVA_SOLICITACAO`, âncora `#nova`, que depende do ajuste em `docs/alteracoes-2026-11-11/AJUSTE-SISTEMA-SOLICITACOES.md`).
- O endereço vem de `public/config-sisaudin.js` (`window.SISAUDIN_CONFIG.urlSolicitacoes`, editável na pasta publicada sem novo build); na falta, de `VITE_URL_SOLICITACOES` e depois do valor fixo em `versoes.js`.
- Conteúdo em `src/data/versoes.js`: a cada versão nova, acrescente-a **no início**, escrita para quem usa o sistema.
