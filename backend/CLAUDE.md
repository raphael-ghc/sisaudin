# Backend do Sisaudin

Java 17, Spring Boot 4, JPA/Hibernate, MySQL. Pacote `sisaudin`. As entidades são usadas direto como corpo das requisições (não há DTOs para os documentos).

## Rodar e testar

- `mvnw.cmd spring-boot:run` (porta 8080). Banco MySQL local `sisaudin_novo_v10`, `ddl-auto=update`.
- Para testar sem derrubar o que está rodando, compile e suba uma cópia em outra porta. Não escreva em `backend/target` com a aplicação no ar.
- JAR só com a API: `mvnw.cmd clean package -DskipTests`. JAR com o front: perfil `-Pcom-front` (o front gerado com `--mode unificado`).

## Onde ficam as regras

- Opções e bloqueios do menu "Criar Documento" e `rotaEditar`: `FluxoDocumentoService` (a `rotaEditar` não segue um padrão único, ex.: `/RelatorioPreliminar/{id}`).
- Tipo e número de RAI/REAI: `DocumentoNumeroService` (`tipoRelatorioDoItem`, `executarComNumeroReservado`).
- Número do Planejamento: `PlanejamentoService`; da Reunião e da Visita: `ReuniaoService`/`VisitaService`.
- Erros de regra: `RegraDocumentoException`, que volta como `{"error": "..."}`.
- Conversões na subida (registro em `sisaudin_migracao`): `RelatorioEspecialMigration`, `PlanejamentoMatrizMigration`, `ImagensDocumentoMigration`.

## Armadilhas

- **`findByItemTrabalhoId`** em repositório de entidade que estende `Documento` falha em tempo de execução: o Spring Data resolve o campo transiente `Documento.itemTrabalhoId`. Use `findByItemTrabalho_Id` ou `@Query`. Ainda quebrado em `PlanoAcaoPreliminar`, `PlanoAcaoFinal` e `DocumentoRepository`.
- **`@JsonIgnoreProperties`** em campo de entidade que recebe objeto na leitura (ex.: `Documento.itemTrabalho`) precisa de `allowSetters = true` quando a lista é só para a escrita. Sem isso, o Jackson perde o construtor do tipo se ele já tiver sido lido antes por outra rota (ex.: salvar um item de trabalho) e passa a recusar com 400 até reiniciar — depende da ordem desde a subida. Para reproduzir, suba uma instância nova e faça as requisições na ordem certa.
- **Campo novo** precisa estar na entidade e na cópia do serviço (`updateById`/`saveOrUpdate` copiam campo a campo), além do envio da tela. O Planejamento grava o objeto inteiro (campo ausente vira nulo). A Matriz copia só cabeçalho e fatos (`MatrizAchadosService.atualizar`); questão ausente no envio não é apagada.
- **PATCH de relatório sem as listas** (`constatacoes`, `preliminares`, `anexosFinais`) apaga as filhas: a entidade inicia as listas vazias e o serviço trata vazio como "remover tudo". Ao testar a API à mão, mande as listas completas.
- **Listas do RAI-P, RAI-F, NA-P e NA-F** passam por `MesclaItensDocumento`: id que não está naquela lista do documento vira item novo, inclusive recomendação levada para outra constatação (vira cópia com id novo: mover a entidade fazia o `orphanRemoval` apagá-la, 10/12); a ordem é a posição na lista e a leitura ordena por `ordem, id`. Mudança nesses serviços passa por essa rotina.
- **Coluna antiga `NOT NULL` sem mapeamento** quebra todo INSERT na tabela ("Field 'x' doesn't have a default value") e desfaz o salvamento inteiro do documento; o `ddl-auto=update` não remove nem relaxa colunas. Caso de 10/12: `nota_preliminar_recomendacao.constatacao_id` (NA-P não gravava constatação com recomendação), corrigido por `NotaPreliminarRecomendacaoMigration`. Para procurar outras: `information_schema.COLUMNS` com `IS_NULLABLE='NO'` e `COLUMN_DEFAULT IS NULL`, comparando com a entidade.
- **Numeração concorrente**: `executarComNumeroReservado` só protege com uma instância do backend.

## PDF (`PdfGeneratorService`)

- Recebe o HTML da prévia com o CSS da página; não força fonte. Desenha a folha timbrada com o PDFBox (capa sem ela; numeração visível a partir de `#page-sumario`) e liga o sumário ao título pelo `href="#id"` do `.toc-link`.
- Margens em `MARGEM_*` e `MARGEM_*_PT` (topo 30, base 26, laterais 15 mm) — iguais ao `@page` de `frontend/src/styles/documento.css`; mude nos dois. Topo e base menores esbarram no logotipo (~22 mm do topo) e no rodapé (~15 a 20 mm da base).
- O `@page` que `aplicarMargens` acrescenta não leva `size` (10/12): no Chromium ele vence o `size: A4 landscape` das páginas nomeadas (`landscape-page` do Plano de Ação no RAI/REAI/NA, `landscape` da Matriz de Planejamento no `index.css`) e as deixava em retrato. O A4 vem do `documento.css` e do `setFormat("A4")`. O logotipo é centralizado pela largura da página.
- Não ligue o `prettyPrint` do Jsoup: cria linhas em branco nos textos com `white-space: pre-line`.
- O Chromium fica aberto entre gerações, numa thread só (o Playwright não aceita várias).

## Imagens e uploads

`POST /api/imagens` grava em `uploads/imagens/{sha256}.ext`. Só a leitura dessa pasta é liberada sem login (`SecurityConfig`); o resto de `/uploads` exige login. A API em si está toda em `permitAll` (ver plano de segurança em `docs/HISTORICO-ENTREGAS.md`).
