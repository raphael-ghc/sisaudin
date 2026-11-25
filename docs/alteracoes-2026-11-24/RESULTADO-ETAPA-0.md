# Etapa 0: confirmação dos defeitos

Data: 24/11/2026. Ambiente: cópia descartável do banco local (`sisaudin_etapa0`, apagada ao fim) e backend compilado do repositório na porta 8091. O banco local de trabalho e o backend principal não foram tocados.

Os testes chamaram a API com **o mesmo conteúdo que a tela do RAI-P envia** no salvamento automático (`etapa0.mjs`, montado a partir de `RelatorioPreliminar.jsx`). As telas do RAI-F, da NA-P e da NA-F usam o mesmo arrasto e o mesmo envio.

## 1. Arrastar informação para as constatações: confirmado, com perda de dados

Teste: no RAI-P do IT-79, a informação 29 foi arrastada para o fim das constatações e o documento foi salvo. Existe uma constatação 29, mas ela pertence ao RAI-P do IT-52.

| | Antes | Depois |
|---|---|---|
| Constatação 29: documento | RAI-P do IT-52 | **RAI-P do IT-79** |
| Constatação 29: título | "Necessidade de impulsionamento dos procedimentos…" | "INFORMAÇÃO 01: Do enquadramento sindical…" |
| Constatação 29: texto | "A entidade mantém programa de integridade…" | "A Empresa SC Administração e Serviços…" |
| Constatações do RAI-P do IT-52 | 14 | **13** |

A constatação do IT-52 foi **sobrescrita e levada para outro relatório**. Título e texto originais se perdem; só um backup os recupera. O RAI-P do IT-79 ficou certo do ponto de vista de quem arrastou, o que esconde o problema.

- **Quando acontece:** sempre que alguém arrasta entre "Informações Preliminares" e "Constatações" e o id do item arrastado existe na outra tabela. Ids baixos (itens antigos) quase sempre existem, por isso o risco é alto.
- **No sentido contrário** (constatação → informação), o mesmo mecanismo sobrescreve uma informação de outro documento.
- **Se a constatação atingida tiver recomendações:** elas continuam ligadas a ela, e portanto vão junto para o outro relatório.

**Já aconteceu?** A verificação `verificar-itens-sobrescritos.sql` (só leitura) procura constatações com título de informação (e o contrário) e finais com mais constatações que o preliminar.
- Na cópia, apontou exatamente o caso do teste.
- **No banco local original, não apontou nada.**
- As cópias antigas de produção que existem nesta máquina (`sisaudin_prod_v7`, `sisaudin_v17_old_prod*`) são de antes da estrutura atual e não servem.
- **Rodar em produção.** A verificação só aponta suspeitos: se a informação arrastada não tinha "Informação" no título, o sinal não aparece.

## 2. Mover recomendação para outra constatação: funciona, mas a ordem se perde

Teste: no RAI-P do IT-43, a recomendação 76 foi arrastada da constatação 55 para o fim da constatação 56.

- A recomendação **manteve o id 76** e passou para a constatação 56, sem perda de dados. No modelo novo, os papéis de trabalho vão junto com ela.
- Ao reler, ela aparece **em primeiro** na constatação 56, e não no fim. Confirma que a ordem das recomendações do RAI-P não é gravada (falta a coluna `ordem`).

## 3. NA-F nasce vazia: confirmado, e também sem número

Teste: abrir a NA-F do IT-55, que tem NA-P (número 02/2025, com introdução e uma constatação) e não tem NA-F.

- A NA-F foi criada **sem informações, sem constatações e sem introdução**, porque o `NotaFinalService` copia o RAI-P do item, que não existe.
- A NA-F também foi criada **sem número e sem ano**. Ela deveria herdar 02/2025 da NA-P. Achado novo, a tratar junto.

## Consequências para o plano

1. **O defeito 1 é urgente e independente do plano.** Ele destrói dados de outros relatórios em uso normal. A correção mínima pode ir antes de tudo:
   - **Tela:** no arrasto entre informação e constatação, mandar o item como novo (sem id). A mudança é de poucas linhas em cada uma das quatro telas.
   - **Backend:** recusar ou tratar como novo um item cujo id não é do próprio documento. Isso protege também contra outras chamadas.
2. O defeito 2 confirma a coluna `ordem` na recomendação do RAI-P (já na etapa 1).
3. O defeito 3 passa a incluir o número: a NA-F tem de copiar a NA-P e herdar número e ano.
