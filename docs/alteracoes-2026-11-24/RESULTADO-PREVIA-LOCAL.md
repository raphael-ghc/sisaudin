# Prévia da chave por id: resultado no banco local

Data: 24/11/2026. Banco: `sisaudin_novo_v10` local (cópia de teste). Script: `previa-anexos-por-id.sql` (só leitura). Plano: `PLANO-ANEXOS-POR-ID.md`.

## Papéis de trabalho

O banco local tem **3 papéis de trabalho** de Relatório de Auditoria e **nenhum** de Nota de Auditoria:

| Arquivo | Seção atual | Item | Vai ligar a | Situação |
|---|---|---|---|---|
| analise_do_ativo.pdf | 3.1 - Informação Preliminar | IT-71 | informação 38 do RAI-P | Automática |
| analise_do_passivo.pdf | 3.2 - Informação Preliminar | IT-71 | informação 39 do RAI-P | Automática |
| analise_da_DRE.pdf | 3.3 - Informação Preliminar | IT-71 | informação 40 do RAI-P | Automática |

O IT-71 tem só o RAI-P (sem final), então não há dúvida. **Nenhum papel de trabalho ambíguo no banco local.** Em produção o número deve ser bem maior: rodar a prévia lá antes da subida.

## Ligação dos itens do final ao preliminar

Pares comparados: 7 RAI-P/RAI-F e 11 NA-P/NA-F.

| | Automática | Mudou de posição | Conferir | Sem origem |
|---|---|---|---|---|
| Constatações (55) | 45 | 9 | 1 | 0 |
| Informações (39) | 38 | 0 | 1 | 0 |
| Recomendações (111) | 78 | 9 | 12 | 12 |

- **Mudou de posição** (ligação segura, pelo título ou texto igual):
  - NA-F do IT-47: as quatro constatações foram reordenadas (1↔3, 2↔4);
  - RAI-F do IT-41: constatações 2 e 3 (a antiga 2 foi excluída no final);
  - RAI-F do IT-79: constatações 3, 4 e 5 trocaram de lugar;
  - recomendações reordenadas nos IT-32 (NA), 35 e 43 (RAI).

  Com a chave por posição, esses itens já mostram hoje os papéis de trabalho de outra constatação. A chave por id corrige isso.
- **Conferir**:
  - RAI do IT-79, constatação 2: título reescrito ("Diferenças salariais decorrentes do enquadramento sindical" → "Enquadramento sindical e diferenças salariais decorrentes…");
  - NA do IT-78: informação sem título nos dois documentos;
  - 12 recomendações com texto alterado no final, a maioria no RAI do IT-79 (várias começam igual, "Notificar a empresa SC…") e no RAI do IT-42 (textos que começam iguais).
- **Sem origem**: recomendações criadas só no final (4 no RAI, 6 na NA, por exemplo cinco novas na NA-F do IT-56) e 2 cuja sugestão pela posição já era de outra recomendação (IT-32 NA e IT-79 RAI). Ficam com chave própria do final.
- **Preliminar sem par no final**: 1, a constatação 182 do RAI do IT-41 ("Extrapolação do Teto Quantitativo Autorizado pelo MGI"), excluída no final.

Os prefixos de numeração no início ("Constatação 01 -", "01.") não contam na comparação; por isso o caso "Constatação 01 - Fragilidade…" da NA do IT-32 ficou automático.

## Teste da regra dos papéis de trabalho com casos fictícios

Como o banco local só tem casos simples, a saída 6 foi testada com 11 linhas fictícias montadas dentro da consulta (nada gravado no banco):

| Caso | Resultado |
|---|---|
| `4.2` no IT-79 (preliminar 89; no final, a 67, ligada à 89) | automática: constatação 89 e cópia final 67 |
| `4.3` no IT-79 (preliminar 90; no final, a posição 3 é a 68, vinda da 154) | conferir; fica com a 90 e com a cópia dela no final, a 70 (D4) |
| `4.4` no IT-41 (o final só tem 3) | automática: constatação 184 e cópia final 79 |
| `Recomendação 4.1.1` e `4.2.4` no IT-35 | automática e conferir, ligadas à recomendação do preliminar e à cópia |
| `4.1` na NA do IT-47 (reordenada no final) | conferir; constatação 61 e cópia final 39 |
| `1. INTRODUÇÃO` | seção fixa, no preliminar e no final |
| `Reporte 5` | reporte 5 (do final) |
| `4.9` (não existe) e seção desconhecida | vão para "sem vínculo" |
| `Anexo B` | fica de fora (D1) |

## Achados que entram no plano

1. **A NA-F nasce vazia.** O `NotaFinalService` copia o **RAI-P** do item, e nenhum item com NA-F tem RAI-P. As 11 NA-F do banco batem com as NA-P, então foram preenchidas por outro caminho. Corrigir para copiar a NA-P.
2. **A recomendação do RAI-P não tem coluna de ordem** (`relatorio_recomendacao`): a ordem arrastada na tela não é gravada. As outras três telas gravam.
3. **Mover entre informação e constatação manda o id antigo.** O item arrastado mantém o id da outra tabela, e o backend o grava como se fosse daquela tabela. É provável que isso altere a constatação (ou informação) **de outro documento** que tenha o mesmo id. A confirmar numa cópia do banco (etapa 0 do plano).
4. **Data de criação do final quase sempre vazia** (6 de 7 RAI-F e as 11 NA-F). A sugestão por data para papel de trabalho ambíguo quase nunca vai poder ser usada nos documentos antigos.
