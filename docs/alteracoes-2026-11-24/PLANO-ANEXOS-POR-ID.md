# Papéis de trabalho ligados aos itens por chave estrangeira (opção A, modelo normalizado)

Data: 24/11/2026. Situação: **plano, não aplicado.** Resolve a pendência "chave dos anexos por id" de `docs/alteracoes-2026-11-19/PLANO-ESPACAMENTO-ANEXOS-IMAGENS.md`.

Na pasta:
- `previa-anexos-por-id.sql`: prévia só de leitura, para rodar em produção antes da subida;
- `RESULTADO-PREVIA-LOCAL.md`: resultado no banco local.

Documentos afetados: RAI-P, RAI-F (e REAI), NA-P e NA-F.

## Objetivo

Cada papel de trabalho fica ligado, por chave estrangeira, à informação, constatação, recomendação, reporte ou seção do documento a que pertence. A posição do item deixa de importar:
- reordenar, excluir ou mover itens não troca os arquivos de lugar;
- o preliminar e o final do mesmo item continuam com os mesmos papéis de trabalho;
- os títulos não são usados em nada: só servem uma vez, na conversão dos dados antigos, porque eles nunca registraram de qual item do preliminar veio cada item do final.

## Decisões da área (24/11)

| | Decisão |
|---|---|
| Modelo | Normalizado: tabela de arquivos e tabelas de ligação com chave estrangeira. |
| D1 | Anexos adicionais do fim (`Anexo B`…): **depois**, em outra entrega. Nesta, continuam como estão. |
| D2 | Excluir item com papel de trabalho: **avisar** "Esta constatação tem N papéis de trabalho. Excluir junto?" e, se confirmar, excluir o item e os papéis de trabalho. |
| D3 | Arrastar uma informação para as constatações (ou o contrário) quando ela tem papel de trabalho: **bloquear**. |
| D4 | Papel de trabalho antigo em posição ambígua: **fica com o item do preliminar** (opção a), e a prévia lista esses casos. |
| D5 | Itens "conferir" na ligação final → preliminar: **aceitar a sugestão** da prévia. |

## Por que a tabela atual fere as formas normais

Hoje o `anexo_documento` guarda `item_trabalho_id`, `documento` e `secao` (`4.2 - Constatação`):
- **`secao` é um dado derivado e instável:** a posição do item muda quando a lista muda.
- **`item_trabalho_id` e `documento` são redundantes:** são dedutíveis do item a que o arquivo pertence (dependência transitiva, contra a 3ª forma normal).

## Modelo novo

```mermaid
erDiagram
    item_trabalho ||--o| relatorio_preliminar : ""
    item_trabalho ||--o| relatorio_final : ""
    relatorio_preliminar ||--o{ relatorio_informacao_preliminar : ""
    relatorio_preliminar ||--o{ relatorio_constatacao : ""
    relatorio_constatacao ||--o{ relatorio_recomendacao : ""
    relatorio_final ||--o{ relatorio_informacao_final : ""
    relatorio_final ||--o{ relatorio_constatacao_final : ""
    relatorio_constatacao_final ||--o{ relatorio_recomendacao_final : ""
    relatorio_recomendacao_final ||--o{ relatorio_reporte_recomendacao_final : ""
    relatorio_constatacao |o--o{ relatorio_constatacao_final : "origem_id"
    relatorio_recomendacao |o--o{ relatorio_recomendacao_final : "origem_id"
    relatorio_informacao_preliminar |o--o{ relatorio_informacao_final : "origem_id"

    arquivo {
        bigint id PK
        varchar nome_original
        varchar tipo
        varchar caminho
        bigint tamanho
        datetime data_envio
        varchar responsavel
        bigint anexo_documento_id "conversão"
    }
    relatorio_constatacao ||--o{ relatorio_constatacao_arquivo : ""
    arquivo ||--o{ relatorio_constatacao_arquivo : ""
    relatorio_constatacao_final ||--o{ relatorio_constatacao_final_arquivo : ""
    arquivo ||--o{ relatorio_constatacao_final_arquivo : ""
    relatorio_preliminar ||--o{ relatorio_preliminar_arquivo : ""
    arquivo ||--o{ relatorio_preliminar_arquivo : ""
    relatorio_preliminar_arquivo {
        bigint relatorio_preliminar_id PK
        bigint arquivo_id PK
        varchar secao "INTRODUCAO, CONSIDERACOES... ou SEM_VINCULO"
    }
```

O diagrama mostra só algumas ligações. Todas seguem o mesmo padrão, e a NA é igual ao RAI.

**Tabela `arquivo`:** os dados do arquivo e nada mais (3FN). `anexo_documento_id` registra de qual linha antiga ele veio na conversão.

**Ligação com os itens:** tabelas de ligação de duas colunas, ambas chave estrangeira e juntas chave primária. Não têm nulos nem redundância (até a 5FN).

| Documento | Tabelas de ligação |
|---|---|
| RAI-P | `relatorio_informacao_preliminar_arquivo`, `relatorio_constatacao_arquivo`, `relatorio_recomendacao_arquivo` |
| RAI-F | `relatorio_informacao_final_arquivo`, `relatorio_constatacao_final_arquivo`, `relatorio_recomendacao_final_arquivo`, `relatorio_reporte_recomendacao_final_arquivo` |
| NA-P | `nota_preliminar_informacao_arquivo`, `nota_preliminar_constatacao_arquivo`, `nota_preliminar_recomendacao_arquivo` |
| NA-F | `nota_final_informacao_arquivo`, `nota_final_constatacao_arquivo`, `nota_final_recomendacao_arquivo`, `nota_reporte_recomendacao_final_arquivo` |

**Ligação com o documento:** para as seções fixas, que são colunas do documento e não linhas.
- Tabelas: `relatorio_preliminar_arquivo`, `relatorio_final_arquivo`, `nota_preliminar_arquivo` e `nota_final_arquivo`, com documento, arquivo e `secao`. A seção depende da ligação inteira, o que satisfaz a 3FN.
- Valores de `secao`: `INTRODUCAO`, `PLANEJAMENTO_TEXTO_INICIAL`, `OBJETIVO`, `RISCOS`, `ESCOPO`, `LIMITACOES`, `CRITERIOS`, `PROCEDIMENTOS`, `AMOSTRA`, `INFORMACOES_TEXTO_INICIAL`, `CONSTATACOES_TEXTO_INICIAL`, `CONSIDERACOES` e `SEM_VINCULO`. Esta última recebe arquivos antigos cujo item não existe mais, para nada ficar escondido.

**Origem no final:** `origem_id` nas seis tabelas de itens do final, com chave estrangeira para o item do preliminar e `ON DELETE SET NULL`.
- É gravada ao criar o final e não muda ao salvar.
- Serve para manter o compartilhamento: ao enviar um arquivo num lado, o sistema liga também no outro.

**Item de trabalho e documento:** não são mais gravados no arquivo. Saem pelas ligações (arquivo → constatação → relatório → item de trabalho).

**Ordem da recomendação do RAI-P:** coluna `ordem` em `relatorio_recomendacao`. **Já feita na correção de 24/11** (`CORRECAO-ARRASTO-ORDEM-NAF.md`).

**`anexo_documento`:** continua existindo para os outros documentos (Planejamento, Matriz, SAI, Nota Técnica, Parecer…) e para os anexos adicionais (D1). As linhas antigas dos quatro documentos ficam intactas, para o plano de volta.

## Regras de funcionamento

- **Compartilhamento entre preliminar e final:** o mesmo arquivo (uma linha em `arquivo`) é ligado ao item do preliminar e às cópias dele no final.
  - Enviar num item do final que tem origem: liga ao item e à origem.
  - Enviar num item do preliminar que já foi copiado para o final: liga ao item e às cópias.
  - Seções fixas: liga no preliminar e no final do item, quando os dois existem.
- **Remover um papel de trabalho** (lixeira do arquivo): desliga do item e do par dele no outro documento, porque é o mesmo papel de trabalho. O arquivo físico é apagado quando não sobra nenhuma ligação.
- **Excluir item com papel de trabalho (D2):**
  - A tela avisa e pede confirmação. Ao excluir uma constatação, contam também os papéis de trabalho das recomendações dela.
  - Se confirmar, os papéis de trabalho são desligados **deste documento** e o item é excluído.
  - Quando o par no outro documento (preliminar ou final) também tem o arquivo, ele continua lá, e a mensagem diz isso ("3 continuam no preliminar"). O arquivo físico só é apagado quando não sobra ligação.
- **Arrastar (D3):**
  - Entre informação e constatação: bloqueado quando há papel de trabalho. Sem papel de trabalho, vira um item novo (sem id).
  - Recomendação para outra constatação: mantém o id e leva os papéis de trabalho junto.
  - Reordenar: nada muda nas ligações.
- **Item ainda não salvo** (id provisório): o botão "+ Papel de trabalho" fica desabilitado até o salvamento automático.
- **Criação do final:** cada item copiado ganha `origem_id` e as mesmas ligações do item de origem. As seções fixas também são copiadas.

## Etapas

### Etapa 0: confirmar os defeitos (cópia do banco, outra porta)

**Feita em 24/11:** os três foram confirmados (`RESULTADO-ETAPA-0.md`).
- O arrasto entre informação e constatação sobrescreve e leva o item de outro relatório.
- A recomendação movida mantém o id, mas a ordem não é gravada no RAI-P.
- A NA-F nasce vazia e sem número.
- Para saber se o arrasto já causou estrago em produção: `verificar-itens-sobrescritos.sql`.

**Os três foram corrigidos em 24/11, antes deste plano** (`CORRECAO-ARRASTO-ORDEM-NAF.md`). Nas etapas abaixo, os pontos marcados "feito em 24/11" já estão no código.

Testes que foram feitos:

1. Arrastar uma informação para as constatações num RAI-P e salvar. Ver se a constatação de **outro** documento com o mesmo id foi alterada. Se for confirmado, levantar no banco de produção se já aconteceu.
2. Arrastar uma recomendação para outra constatação e salvar. Ver se ela mantém o id ou é apagada e recriada.
3. Criar uma NA-F e confirmar que ela nasce vazia (copia o RAI-P).

### Etapa 1: backend

- **Entidades:**
  - `Arquivo`;
  - nas 14 entidades de itens, a ligação `@ManyToMany` com `@JoinTable`, com `@JsonIgnore` para que o salvamento do documento nunca mexa nas ligações;
  - nos 4 documentos, a ligação com a seção;
  - `origemId` (`@ManyToOne` para a origem, só leitura no JSON) nas 6 entidades do final;
  - `ordem` na recomendação do RAI-P, com `@OrderBy` (feito em 24/11).
- **`PapelTrabalhoService` e `PapelTrabalhoController`** (`/api/papeis-trabalho`), todas as rotas com login, como manda o plano de segurança (2.2):
  - `POST /` (arquivo, tipo do alvo e id do alvo, ou documento e seção): grava o arquivo em `uploads/papeis-trabalho/...`, cria o `arquivo` e as ligações (com o par no outro documento);
  - `GET /documento/{tipo}/{id}`: devolve os papéis de trabalho do documento agrupados (seções fixas, informações, constatações, recomendações e reportes por id, e sem vínculo);
  - `GET /contagem/{tipoAlvo}/{id}`: quantos papéis de trabalho o item tem, incluindo os das recomendações e quantos continuam no par (para a mensagem do D2);
  - `DELETE /{arquivoId}`: remove o papel de trabalho do item e do par;
  - `DELETE /vinculos/{tipoAlvo}/{id}`: desliga os papéis de trabalho de um item deste documento (exclusão confirmada, D2);
  - `GET /{arquivoId}/download`.
- **Criação do final:**
  - `RelatorioFinalService`: `origem_id` e cópia das ligações;
  - `NotaFinalService`: copiar a **NA-P** (feito em 24/11), com `origem_id` e cópia das ligações.
- **Salvar** (`updateById`/`saveOrUpdate` dos quatro serviços, via `MesclaItensDocumento`):
  - item com id que não é deste documento é tratado como novo, para nunca alterar item de outro documento (feito em 24/11);
  - recomendação com id de outra constatação do mesmo documento é movida, mantendo o id (feito em 24/11);
  - item removido que ainda tem papel de trabalho: 409 `{"error": "..."}` (`RegraDocumentoException`). É a proteção para o caso de a tela não ter desligado antes.

### Etapa 2: conversão na subida (`PapeisTrabalhoMigration`)

Cada etapa é registrada em `sisaudin_migracao`, roda depois da `ImagensDocumentoMigration` e segue a regra da prévia:

1. **`2026-11-origem-itens-final`:** preenche `origem_id` dos finais existentes (D5: aceita a sugestão).
   - Título igual na mesma posição; senão, título igual em outra posição (único no preliminar); senão, a mesma posição, se essa origem não for de outro item; senão, sem origem.
   - Recomendações: o mesmo, pelo começo do texto, dentro da constatação ligada.
   - Prefixos de numeração ("Constatação 01 -", "01.") não contam.
2. ~~`2026-11-ordem-recomendacao-raip`~~ **dispensada:** a leitura ordena por `ordem` e depois pelo id, então as recomendações antigas (ordem vazia) já aparecem na ordem de hoje, e o primeiro salvamento grava a ordem.
3. **`2026-11-papeis-trabalho`:** para cada linha de `anexo_documento` de "Relatório de Auditoria" e "Nota de Auditoria", exceto `Anexo X`:
   - cria o `arquivo`, apontando para o mesmo caminho no disco (nada é movido nem apagado);
   - liga ao item do preliminar na posição gravada e às cópias dele no final (D4: preliminar). Só se o preliminar não tiver item naquela posição, liga ao item do final;
   - seção fixa: liga ao documento preliminar e ao final;
   - `Reporte {id}`: liga ao reporte;
   - posição ou seção inexistente: `SEM_VINCULO` no documento preliminar (ou no final, se só ele existir).

O log mostra as contagens por situação, como a prévia.

### Etapa 3: telas (RAI-P, RAI-F, NA-P, NA-F)

- Módulo `src/api/papeisTrabalhoApi.js`, usado pelas quatro telas.
  - A lista de papéis de trabalho passa a vir de `GET /documento/{tipo}/{id}`.
  - Cada `FileAttachmentManager` recebe os arquivos do item pelo id (`constatacoes[id]`), e não pela posição.
  - Somem o `getAnexosBySecao` e as chaves montadas com o índice.
- **Excluir item:** consulta a contagem. Se for maior que zero, mostra o aviso do D2, desliga e então remove o item da lista.
- **Arrastar:** bloqueio do D3, com aviso.
- **Botão desabilitado** em item ainda não salvo.
- **Bloco "Papéis de trabalho sem vínculo"** no fim do formulário, quando houver, com download e remoção.
- Os downloads passam a usar o token (o `api` do Axios), e não `fetch` sem token. Isso adianta parte da fase 3 do plano de segurança.
- A prévia e o PDF não mudam: papéis de trabalho não saem no documento.

### Etapa 4: testes e documentação

- Suíte ANX no `docs/alteracoes-2026-10-27/TESTES-SISTEMA.html`:
  - o papel de trabalho continua no item depois de reordenar, e depois de excluir o item anterior;
  - o mesmo arquivo aparece no RAI-P e no RAI-F, enviado de qualquer um dos lados;
  - item criado só no final tem papéis de trabalho próprios;
  - excluir com papel de trabalho pede confirmação, e o par no outro documento mantém o arquivo;
  - arrastar informação com papel de trabalho é bloqueado;
  - mover recomendação entre constatações leva os papéis de trabalho;
  - NA-F nova vem preenchida com a NA-P;
  - o bloco "sem vínculo" aparece;
  - download sem login é recusado.
- Atualizar o CLAUDE.md, `versoes.js` e o roteiro de implantação.

### Etapa 5 (D1, depois): anexos adicionais e outros documentos

Mesmo modelo para os anexos adicionais (`Anexo B`…) e, se a área quiser, para os papéis de trabalho de Planejamento, Matriz, Nota Técnica, Parecer e SAI. Ao fim, o `anexo_documento` pode ser aposentado.

## Implantação

1. Rodar `previa-anexos-por-id.sql` em produção (ou numa cópia) e mandar as saídas 3, 4 e 6 para a área conferir.
2. Backup do banco **e da pasta `uploads`**.
3. Subida. No log, conferir `[PapeisTrabalhoMigration]` com as contagens e as três etapas em `sisaudin_migracao`.
4. Testes ANX.

**Plano de volta:**
- Voltar o JAR e o front anteriores. As tabelas e colunas novas podem ficar, porque a versão antiga não as usa, e as linhas antigas de `anexo_documento` estão intactas.
- **Perda na volta:** papéis de trabalho enviados depois da subida não aparecem na versão antiga (os arquivos continuam no disco e em `arquivo`), e os removidos depois da subida somem também da versão antiga. Se a volta for necessária, um script recria em `anexo_documento` os enviados no período.

## Riscos

- **Ligação errada em dados antigos:** só nos casos "conferir" que têm papel de trabalho. A prévia lista cada um. A correção é religar o arquivo pela tela (remover e enviar de novo) ou por SQL.
- **Volume de mudança:** são 14 ligações de item e 4 de documento no backend, e as quatro telas grandes e parecidas. A API única e o módulo único no front reduzem a repetição.
- **Ordem das entregas:** pode ir junto da versão proposta 2026.11.2 ou depois dela. Não depende das mudanças de PDF.
