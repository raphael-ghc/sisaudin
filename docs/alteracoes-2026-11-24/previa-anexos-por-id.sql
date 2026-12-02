-- =====================================================================================
-- Prévia da conversão dos papéis de trabalho para o modelo normalizado (opção A, 24/11/2026):
-- tabela arquivo + tabelas de ligação com chave estrangeira para os itens. Plano: PLANO-ANEXOS-POR-ID.md
-- Rodar ANTES da subida, no banco de produção (ou numa cópia).
--
-- Só lê dados. Usa tabelas TEMPORÁRIAS (existem só nesta conexão e somem ao sair);
-- nenhuma tabela do sistema é alterada.
--
-- Como rodar (PowerShell, na pasta do MySQL ou com o caminho completo):
--   Get-Content -Raw -Encoding UTF8 previa-anexos-por-id.sql |
--     & "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -uroot -p sisaudin_novo_v10 --default-character-set=utf8mb4 -t > resultado.txt
--
-- Saídas (na ordem):
--   1. Resumo da ligação dos itens do final ao preliminar (constatações e informações)
--   2. Resumo da ligação das recomendações
--   3. Itens do final que não são automáticos (para a área conferir)
--   4. Recomendações do final que não são automáticas
--   5. Itens do preliminar sem par no final
--   6. Papéis de trabalho: seção atual -> vínculos que serão criados (preliminar e final)
--   7. Resumo dos papéis de trabalho por situação
--   8. Anexos adicionais (Anexo B...), que ficam como estão nesta entrega
--
-- Situações:
--   AUTOMATICA       título/texto igual na mesma posição (ou papel de trabalho sem dúvida)
--   MUDOU_POSICAO    título/texto igual ao de outra posição do preliminar (ligação segura)
--   CONFERIR (...)   parecido, mas não igual; a conversão usa a sugestão e a área confere
--   SEM_ORIGEM       item criado só no final; os papéis de trabalho ligam só a ele
--   SEM_ITEM         papel de trabalho cuja posição não existe mais em nenhum dos dois:
--                    fica no bloco "Papéis de trabalho sem vínculo" do documento
--
-- Os títulos são comparados sem maiúsculas, sem espaços nas pontas e sem prefixos como
-- Constatação 01 - ou 01. no começo. As recomendações (sem título) pelos 60 primeiros
-- caracteres do texto sem formatação.
-- A mesma regra está na conversão automática da subida (PapeisTrabalhoMigration).
--
-- No Workbench o modo de atualização segura (safe update mode) recusa os UPDATE abaixo, feitos
-- só nas tabelas temporárias. O script o desliga nesta conexão e devolve o valor anterior no fim.
-- No Workbench, rodar com o raio (Execute all), sem selecionar trecho.
-- =====================================================================================

SET @safe_updates_antes = @@SQL_SAFE_UPDATES;
SET SQL_SAFE_UPDATES = 0;

DROP TEMPORARY TABLE IF EXISTS t_pares, t_ci, t_pre, t_pre2, t_fin, t_cls, t_cls2, t_cls3, t_usados, t_rusados,
  t_rec, t_rp, t_rp2, t_rf, t_rcls, t_rcls2, t_anx, t_anx_res;

-- Pares preliminar/final do mesmo item (os que compartilham os papéis de trabalho)
CREATE TEMPORARY TABLE t_pares AS
SELECT 'RAI' par, p.item_trabalho_id item, f.data_criacao final_criado
  FROM relatorio_preliminar p JOIN relatorio_final f ON f.item_trabalho_id = p.item_trabalho_id
UNION
SELECT 'NA', p.item_trabalho_id, f.data_criacao
  FROM nota_preliminar p JOIN nota_final f ON f.item_trabalho_id = p.item_trabalho_id;

-- Constatações e informações dos quatro documentos, com a posição em que aparecem na tela
CREATE TEMPORARY TABLE t_ci AS
SELECT x.*, REGEXP_REPLACE(REGEXP_REPLACE(LOWER(TRIM(COALESCE(x.titulo,''))),
         '^(constata..o|informa..o|recomenda..o)?\\s*n?[ºo°]?\\s*[0-9]+\\s*[-–.:)]?\\s*', ''), '\\s+', ' ') chave
FROM (
  SELECT 'RAI' par, 'P' lado, 'Constatação' tipo, p.item_trabalho_id item, c.id, c.titulo,
         ROW_NUMBER() OVER (PARTITION BY p.id ORDER BY COALESCE(c.ordem, 999999), c.id) pos
    FROM relatorio_constatacao c JOIN relatorio_preliminar p ON p.id = c.relatorio_preliminar_id
  UNION ALL
  SELECT 'RAI','F','Constatação', f.item_trabalho_id, c.id, c.titulo,
         ROW_NUMBER() OVER (PARTITION BY f.id ORDER BY COALESCE(c.ordem, 999999), c.id)
    FROM relatorio_constatacao_final c JOIN relatorio_final f ON f.id = c.relatorio_final_id
  UNION ALL
  SELECT 'NA','P','Constatação', p.item_trabalho_id, c.id, c.titulo,
         ROW_NUMBER() OVER (PARTITION BY p.id ORDER BY COALESCE(c.ordem, 999999), c.id)
    FROM nota_preliminar_constatacao c JOIN nota_preliminar p ON p.id = c.nota_preliminar_id
  UNION ALL
  SELECT 'NA','F','Constatação', f.item_trabalho_id, c.id, c.titulo,
         ROW_NUMBER() OVER (PARTITION BY f.id ORDER BY COALESCE(c.ordem, 999999), c.id)
    FROM nota_final_constatacao c JOIN nota_final f ON f.id = c.nota_final_id
  UNION ALL
  SELECT 'RAI','P','Informação', p.item_trabalho_id, i.id, i.titulo,
         ROW_NUMBER() OVER (PARTITION BY p.id ORDER BY COALESCE(i.ordem, 999999), i.id)
    FROM relatorio_informacao_preliminar i JOIN relatorio_preliminar p ON p.id = i.relatorio_preliminar_id
  UNION ALL
  SELECT 'RAI','F','Informação', f.item_trabalho_id, i.id, i.titulo,
         ROW_NUMBER() OVER (PARTITION BY f.id ORDER BY COALESCE(i.ordem, 999999), i.id)
    FROM relatorio_informacao_final i JOIN relatorio_final f ON f.id = i.relatorio_final_id
  UNION ALL
  SELECT 'NA','P','Informação', p.item_trabalho_id, i.id, i.titulo,
         ROW_NUMBER() OVER (PARTITION BY p.id ORDER BY COALESCE(i.ordem, 999999), i.id)
    FROM nota_preliminar_informacao i JOIN nota_preliminar p ON p.id = i.nota_preliminar_id
  UNION ALL
  SELECT 'NA','F','Informação', f.item_trabalho_id, i.id, i.titulo,
         ROW_NUMBER() OVER (PARTITION BY f.id ORDER BY COALESCE(i.ordem, 999999), i.id)
    FROM nota_final_informacao i JOIN nota_final f ON f.id = i.nota_final_id
) x;

-- O MySQL não deixa usar a mesma tabela temporária duas vezes numa consulta: daí as cópias.
CREATE TEMPORARY TABLE t_pre AS
SELECT c.*, COUNT(*) OVER (PARTITION BY c.par, c.item, c.tipo, c.chave) repet
  FROM t_ci c JOIN t_pares USING (par, item) WHERE c.lado = 'P';
CREATE TEMPORARY TABLE t_pre2 AS SELECT * FROM t_pre;
CREATE TEMPORARY TABLE t_fin AS SELECT c.* FROM t_ci c JOIN t_pares USING (par, item) WHERE c.lado = 'F';

CREATE TEMPORARY TABLE t_cls AS
SELECT f.par, f.item, f.tipo, f.pos pos_final, f.id id_final, f.titulo titulo_final,
       mp.id id_prel_mesma_pos, mp.titulo titulo_prel_mesma_pos,
       mt.id id_prel_mesmo_titulo, mt.pos pos_prel_mesmo_titulo,
       CASE
         WHEN mp.id IS NOT NULL AND mp.chave = f.chave AND f.chave <> '' AND mp.repet = 1 THEN 'AUTOMATICA'
         WHEN mt.id IS NOT NULL THEN 'MUDOU_POSICAO'
         WHEN mp.id IS NOT NULL AND (f.chave = '' OR mp.repet > 1) THEN 'CONFERIR (título vazio ou repetido)'
         WHEN mp.id IS NOT NULL THEN 'CONFERIR (título diferente)'
         ELSE 'SEM_ORIGEM'
       END situacao,
       CASE
         WHEN mp.id IS NOT NULL AND mp.chave = f.chave AND f.chave <> '' AND mp.repet = 1 THEN mp.id
         WHEN mt.id IS NOT NULL THEN mt.id
         ELSE mp.id                      -- CONFERIR: sugestão pela posição; SEM_ORIGEM: nulo
       END origem
  FROM t_fin f
  LEFT JOIN t_pre  mp ON mp.par = f.par AND mp.item = f.item AND mp.tipo = f.tipo AND mp.pos = f.pos
  LEFT JOIN t_pre2 mt ON mt.par = f.par AND mt.item = f.item AND mt.tipo = f.tipo
                     AND mt.chave = f.chave AND mt.chave <> '' AND mt.repet = 1 AND mt.pos <> f.pos;
ALTER TABLE t_cls MODIFY situacao VARCHAR(80);

-- A sugestão pela posição (CONFERIR) não pode repetir uma origem já tomada por correspondência exata.
CREATE TEMPORARY TABLE t_usados AS
SELECT par, item, tipo, origem FROM t_cls WHERE situacao IN ('AUTOMATICA', 'MUDOU_POSICAO');
UPDATE t_cls c JOIN t_usados u ON u.par = c.par AND u.item = c.item AND u.tipo = c.tipo AND u.origem = c.origem
   SET c.origem = NULL, c.situacao = 'SEM_ORIGEM (a sugestão já é de outro item)'
 WHERE c.situacao LIKE 'CONFERIR%';
CREATE TEMPORARY TABLE t_cls2 AS SELECT * FROM t_cls;

-- Recomendações (a do RAI-P não tem coluna de ordem: vale a ordem do id)
CREATE TEMPORARY TABLE t_rec AS
SELECT x.par, x.lado, x.cid, x.id, x.pos,
       LEFT(REGEXP_REPLACE(TRIM(REGEXP_REPLACE(REGEXP_REPLACE(LOWER(COALESCE(x.content,'')), '<[^>]+>', ' '), '&nbsp;|\\s+', ' ')),
            '^(recomenda..o)?\\s*[0-9]+(\\.[0-9]+)*\\s*[-–.:)]?\\s*', ''), 60) txt
FROM (
  SELECT 'RAI' par, 'P' lado, r.constatacao_id cid, r.id, r.content,
         ROW_NUMBER() OVER (PARTITION BY r.constatacao_id ORDER BY r.id) pos
    FROM relatorio_recomendacao r
  UNION ALL
  SELECT 'RAI','F', r.constatacao_final_id, r.id, r.content,
         ROW_NUMBER() OVER (PARTITION BY r.constatacao_final_id ORDER BY COALESCE(r.ordem, 999999), r.id)
    FROM relatorio_recomendacao_final r
  UNION ALL
  SELECT 'NA','P', r.nota_preliminar_constatacao_id, r.id, r.content,
         ROW_NUMBER() OVER (PARTITION BY r.nota_preliminar_constatacao_id ORDER BY COALESCE(r.ordem, 999999), r.id)
    FROM nota_preliminar_recomendacao r
  UNION ALL
  SELECT 'NA','F', r.constatacao_final_id, r.id, r.content,
         ROW_NUMBER() OVER (PARTITION BY r.constatacao_final_id ORDER BY COALESCE(r.ordem, 999999), r.id)
    FROM nota_final_recomendacao r
) x;
CREATE TEMPORARY TABLE t_rp  AS SELECT r.*, COUNT(*) OVER (PARTITION BY r.par, r.cid, r.txt) repet FROM t_rec r WHERE r.lado = 'P';
CREATE TEMPORARY TABLE t_rp2 AS SELECT * FROM t_rp;
CREATE TEMPORARY TABLE t_rf  AS SELECT * FROM t_rec WHERE lado = 'F';

-- Recomendações do final: dentro da constatação já ligada (origem), mesma lógica das constatações
CREATE TEMPORARY TABLE t_rcls AS
SELECT l.par, l.item, l.pos_final pos_constatacao, l.id_final cid_final, l.origem cid_prel,
       f.pos, f.id id_final, f.txt txt_final, mp.id id_prel_mesma_pos, mp.txt txt_prel_mesma_pos,
       mt.id id_prel_mesmo_texto,
       CASE
         WHEN l.origem IS NULL THEN 'SEM_ORIGEM'
         WHEN mp.id IS NOT NULL AND mp.txt = f.txt AND f.txt <> '' AND mp.repet = 1 THEN 'AUTOMATICA'
         WHEN mt.id IS NOT NULL THEN 'MUDOU_POSICAO'
         WHEN mp.id IS NOT NULL THEN 'CONFERIR (texto diferente)'
         ELSE 'SEM_ORIGEM'
       END situacao,
       CASE
         WHEN l.origem IS NULL THEN NULL
         WHEN mp.id IS NOT NULL AND mp.txt = f.txt AND f.txt <> '' AND mp.repet = 1 THEN mp.id
         WHEN mt.id IS NOT NULL THEN mt.id
         ELSE mp.id
       END origem
  FROM t_cls l
  JOIN t_rf f ON f.par = l.par AND f.cid = l.id_final
  LEFT JOIN t_rp  mp ON mp.par = l.par AND mp.cid = l.origem AND mp.pos = f.pos
  LEFT JOIN t_rp2 mt ON mt.par = l.par AND mt.cid = l.origem AND mt.txt = f.txt AND mt.txt <> ''
                    AND mt.repet = 1 AND mt.pos <> f.pos
 WHERE l.tipo = 'Constatação';
ALTER TABLE t_rcls MODIFY situacao VARCHAR(80);

CREATE TEMPORARY TABLE t_rusados AS
SELECT par, origem FROM t_rcls WHERE situacao IN ('AUTOMATICA', 'MUDOU_POSICAO');
UPDATE t_rcls r JOIN t_rusados u ON u.par = r.par AND u.origem = r.origem
   SET r.origem = NULL, r.situacao = 'SEM_ORIGEM (a sugestão já é de outra recomendação)'
 WHERE r.situacao LIKE 'CONFERIR%';

-- ------------------------------------------------------------------ 1 e 2. Resumos
SELECT '1. Constatações e informações do final' saida, par, tipo, situacao, COUNT(*) n
  FROM t_cls GROUP BY par, tipo, situacao ORDER BY par, tipo, situacao;

SELECT '2. Recomendações do final' saida, par, situacao, COUNT(*) n
  FROM t_rcls GROUP BY par, situacao ORDER BY par, situacao;

-- ------------------------------------------------------------------ 3. Itens para conferir
SELECT '3. Conferir' saida, par, item, tipo, pos_final pos, id_final, LEFT(titulo_final, 60) titulo_final,
       id_prel_mesma_pos, LEFT(titulo_prel_mesma_pos, 60) titulo_prel_mesma_pos,
       id_prel_mesmo_titulo, pos_prel_mesmo_titulo, situacao, origem origem_sugerida
  FROM t_cls WHERE situacao <> 'AUTOMATICA' ORDER BY par, item, tipo, pos_final;

-- ------------------------------------------------------------------ 4. Recomendações para conferir
SELECT '4. Conferir recomendação' saida, par, item, pos_constatacao, pos, id_final, LEFT(txt_final, 50) txt_final,
       id_prel_mesma_pos, LEFT(txt_prel_mesma_pos, 50) txt_prel_mesma_pos, id_prel_mesmo_texto, situacao,
       origem origem_sugerida
  FROM t_rcls WHERE situacao <> 'AUTOMATICA' ORDER BY par, item, pos_constatacao, pos;

-- ------------------------------------------------------------------ 5. Preliminar sem par no final
SELECT '5. Preliminar sem par no final' saida, p.par, p.item, p.tipo, p.pos, p.id, LEFT(p.titulo, 60) titulo
  FROM t_pre p
 WHERE NOT EXISTS (SELECT 1 FROM t_cls c WHERE c.par = p.par AND c.item = p.item AND c.tipo = p.tipo AND c.origem = p.id)
 ORDER BY p.par, p.item, p.tipo, p.pos;

-- ------------------------------------------------------------------ 6. Papéis de trabalho
-- Vínculos que a conversão vai criar no modelo normalizado (tabela arquivo + tabelas de ligação).
-- Regra D4 (a): o arquivo gravado por posição vai para o item do PRELIMINAR naquela posição e para
-- as cópias desse item no final (origem). Só quando o preliminar não tem item naquela posição ele
-- vai para o item do final. Seções fixas: para o preliminar e para o final do item (eram compartilhadas).
-- Reportes ("Reporte {id}") já são por id. Anexos adicionais ("Anexo B"...) ficam como estão (D1: depois).
CREATE TEMPORARY TABLE t_anx AS
SELECT a.id anexo_id, a.item_trabalho_id item, a.documento, a.secao, a.file_name, a.data_hora, a.responsavel,
       CASE a.documento WHEN 'Relatório de Auditoria' THEN 'RAI' ELSE 'NA' END par,
       CASE WHEN a.secao REGEXP '^3\\.[0-9]+ - Informação Preliminar$' THEN 'Informação'
            WHEN a.secao REGEXP '^4\\.[0-9]+ - Constatação$' THEN 'Constatação'
            WHEN a.secao REGEXP '^Recomendação 4\\.[0-9]+\\.[0-9]+$' THEN 'Recomendação'
            WHEN a.secao REGEXP '^Reporte [0-9]+$' THEN 'Reporte'
            ELSE 'Seção fixa' END tipo,
       CASE WHEN a.secao REGEXP '^(3|4)\\.[0-9]+ - ' THEN CAST(SUBSTRING_INDEX(SUBSTRING_INDEX(a.secao, ' ', 1), '.', -1) AS UNSIGNED)
            WHEN a.secao REGEXP '^Recomendação 4\\.' THEN CAST(SUBSTRING_INDEX(SUBSTRING_INDEX(a.secao, '.', 2), '.', -1) AS UNSIGNED)
       END pos,
       CASE WHEN a.secao REGEXP '^Recomendação 4\\.' THEN CAST(SUBSTRING_INDEX(a.secao, '.', -1) AS UNSIGNED) END pos_rec,
       CASE WHEN a.secao REGEXP '^Reporte [0-9]+$' THEN CAST(SUBSTRING_INDEX(a.secao, ' ', -1) AS UNSIGNED) END reporte_id,
       CASE a.secao
         WHEN '1. INTRODUÇÃO' THEN 'INTRODUCAO'
         WHEN 'Planejamento - Texto Inicial' THEN 'PLANEJAMENTO_TEXTO_INICIAL'
         WHEN '2.1. Objetivo da Auditoria' THEN 'OBJETIVO'
         WHEN '2.2. Riscos Envolvidos' THEN 'RISCOS'
         WHEN '2.3. Escopo da Auditoria' THEN 'ESCOPO'
         WHEN '2.4. Limitações do Escopo' THEN 'LIMITACOES'
         WHEN '2.5. Critérios Legais e de Referência' THEN 'CRITERIOS'
         WHEN '2.6. Principais Procedimentos' THEN 'PROCEDIMENTOS'
         WHEN '2.7 Seleção da Amostra' THEN 'AMOSTRA'
         WHEN 'Informações Preliminares - Texto Inicial' THEN 'INFORMACOES_TEXTO_INICIAL'
         WHEN 'Constatações e Recomendações - Texto Inicial' THEN 'CONSTATACOES_TEXTO_INICIAL'
         WHEN '5. CONSIDERAÇÕES FINAIS' THEN 'CONSIDERACOES'
       END secao_fixa
  FROM anexo_documento a
 WHERE a.documento IN ('Relatório de Auditoria', 'Nota de Auditoria')
   AND a.secao NOT REGEXP '^Anexo [A-Z]+$';

CREATE TEMPORARY TABLE t_anx_res AS
SELECT a.*, pr.final_criado,
       CASE WHEN a.tipo = 'Recomendação' THEN rp.id ELSE cp.id END cand_prel,
       CASE WHEN a.tipo = 'Recomendação' THEN rf.id_final ELSE cf.id_final END cand_final,
       CASE WHEN a.tipo = 'Recomendação' THEN rf.origem ELSE cf.origem END cand_final_origem
  FROM t_anx a
  LEFT JOIN t_pares pr ON pr.par = a.par AND pr.item = a.item
  LEFT JOIN t_ci cp ON a.tipo IN ('Informação', 'Constatação') AND cp.par = a.par AND cp.lado = 'P' AND cp.item = a.item AND cp.tipo = a.tipo AND cp.pos = a.pos
  LEFT JOIN t_cls cf ON a.tipo IN ('Informação', 'Constatação') AND cf.par = a.par AND cf.item = a.item AND cf.tipo = a.tipo AND cf.pos_final = a.pos
  LEFT JOIN t_cls2 cc ON a.tipo = 'Recomendação' AND cc.par = a.par AND cc.item = a.item AND cc.tipo = 'Constatação' AND cc.pos_final = a.pos
  LEFT JOIN t_rcls rf ON a.tipo = 'Recomendação' AND rf.cid_final = cc.id_final AND rf.par = a.par AND rf.pos = a.pos_rec
  LEFT JOIN t_pre pc ON a.tipo = 'Recomendação' AND pc.par = a.par AND pc.item = a.item AND pc.tipo = 'Constatação' AND pc.pos = a.pos
  LEFT JOIN t_rp rp ON a.tipo = 'Recomendação' AND rp.par = a.par AND rp.cid = pc.id AND rp.pos = a.pos_rec;

-- Recomendação de item sem final: candidato direto no preliminar.
UPDATE t_anx_res a
  JOIN t_ci c ON c.par = a.par AND c.lado = 'P' AND c.item = a.item AND c.tipo = 'Constatação' AND c.pos = a.pos
  JOIN t_rec r ON r.par = a.par AND r.lado = 'P' AND r.cid = c.id AND r.pos = a.pos_rec
   SET a.cand_prel = r.id
 WHERE a.tipo = 'Recomendação' AND a.cand_prel IS NULL;

CREATE TEMPORARY TABLE t_cls3 AS SELECT * FROM t_cls;
CREATE TEMPORARY TABLE t_rcls2 AS SELECT * FROM t_rcls;

SELECT '6. Papéis de trabalho' saida, a.anexo_id, a.par, a.item, a.secao secao_atual, a.file_name, a.data_hora,
       CASE
         WHEN a.tipo = 'Reporte' THEN 'AUTOMATICA (reporte, já por id)'
         WHEN a.tipo = 'Seção fixa' AND a.secao_fixa IS NULL THEN 'SEÇÃO DESCONHECIDA (vai para Sem vínculo)'
         WHEN a.tipo = 'Seção fixa' THEN 'AUTOMATICA (seção fixa)'
         WHEN a.cand_prel IS NULL AND a.cand_final IS NULL THEN 'SEM_ITEM (vai para Sem vínculo)'
         WHEN a.cand_prel IS NULL THEN 'SÓ NO FINAL'
         WHEN a.cand_final IS NOT NULL AND NOT (a.cand_final_origem <=> a.cand_prel)
              THEN 'CONFERIR (no final, esta posição é de outro item; fica com o do preliminar)'
         ELSE 'AUTOMATICA'
       END situacao,
       CASE
         WHEN a.tipo = 'Seção fixa' AND a.secao_fixa IS NOT NULL THEN CONCAT('documento preliminar, seção ', a.secao_fixa)
         WHEN a.cand_prel IS NOT NULL THEN CONCAT(LOWER(a.tipo), ' ', a.cand_prel)
       END vinculo_preliminar,
       CASE
         WHEN a.tipo = 'Reporte' THEN CONCAT('reporte ', a.reporte_id, ' (do final)')
         WHEN a.tipo = 'Seção fixa' AND a.secao_fixa IS NOT NULL
              AND EXISTS (SELECT 1 FROM t_pares p WHERE p.par = a.par AND p.item = a.item)
              THEN CONCAT('documento final, seção ', a.secao_fixa)
         WHEN a.tipo IN ('Informação', 'Constatação') AND a.cand_prel IS NOT NULL
              THEN (SELECT CONCAT(LOWER(a.tipo), ' final ', GROUP_CONCAT(c.id_final)) FROM t_cls3 c
                     WHERE c.par = a.par AND c.item = a.item AND c.tipo = a.tipo AND c.origem = a.cand_prel)
         WHEN a.tipo = 'Recomendação' AND a.cand_prel IS NOT NULL
              THEN (SELECT CONCAT('recomendação final ', GROUP_CONCAT(r.id_final)) FROM t_rcls2 r
                     WHERE r.par = a.par AND r.origem = a.cand_prel)
         WHEN a.cand_prel IS NULL AND a.cand_final IS NOT NULL THEN CONCAT(LOWER(a.tipo), ' final ', a.cand_final)
       END vinculo_final
  FROM t_anx_res a ORDER BY a.par, a.item, a.secao;

-- ------------------------------------------------------------------ 7. Resumo dos papéis de trabalho
SELECT '7. Papéis de trabalho por situação' saida, par,
       CASE
         WHEN tipo = 'Reporte' THEN 'AUTOMATICA (reporte)'
         WHEN tipo = 'Seção fixa' AND secao_fixa IS NULL THEN 'SEÇÃO DESCONHECIDA'
         WHEN tipo = 'Seção fixa' THEN 'AUTOMATICA (seção fixa)'
         WHEN cand_prel IS NULL AND cand_final IS NULL THEN 'SEM_ITEM'
         WHEN cand_prel IS NULL THEN 'SÓ NO FINAL'
         WHEN cand_final IS NOT NULL AND NOT (cand_final_origem <=> cand_prel) THEN 'CONFERIR'
         ELSE 'AUTOMATICA'
       END situacao, COUNT(*) n
  FROM t_anx_res GROUP BY 2, 3 ORDER BY 2, 3;

-- Anexos adicionais (Anexo B...) que continuam no anexo_documento (D1: depois)
SELECT '8. Anexos adicionais (ficam como estão)' saida, documento, COUNT(*) n
  FROM anexo_documento WHERE documento IN ('Relatório de Auditoria', 'Nota de Auditoria') AND secao REGEXP '^Anexo [A-Z]+$'
 GROUP BY documento;

DROP TEMPORARY TABLE IF EXISTS t_pares, t_ci, t_pre, t_pre2, t_fin, t_cls, t_cls2, t_cls3, t_usados, t_rusados,
  t_rec, t_rp, t_rp2, t_rf, t_rcls, t_rcls2, t_anx, t_anx_res;

SET SQL_SAFE_UPDATES = @safe_updates_antes;
