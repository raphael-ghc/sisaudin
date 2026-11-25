-- =====================================================================================
-- Verificação (só leitura): sinais de itens sobrescritos pelo defeito do arrasto
-- entre "Informações Preliminares" e "Constatações" (etapa 0 do plano de 24/11).
--
-- O defeito: ao arrastar uma informação para as constatações (ou o contrário), a tela manda
-- o id antigo, e o backend grava por cima do item que tem esse id NA OUTRA TABELA, mesmo que
-- seja de outro documento. Esse item muda de documento e perde título e texto.
--
-- Não há registro de quando isso aconteceu. As consultas abaixo apontam SUSPEITOS:
--   A. constatação com título de informação, ou informação com título de constatação;
--   B. documento final com mais constatações que o preliminar do mesmo item (o preliminar
--      pode ter perdido uma).
-- Comparar ids (item com id "no meio" da faixa de outro documento) foi testado e descartado:
-- documentos editados na mesma época intercalam ids normalmente, e o sinal dá falsos positivos.
-- Cada suspeito precisa ser conferido pela área no documento (e, se houver, no PDF enviado).
--
-- Como rodar:
--   Get-Content -Raw -Encoding UTF8 verificar-itens-sobrescritos.sql |
--     & "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -uroot -p sisaudin_novo_v10 --default-character-set=utf8mb4 -t
-- =====================================================================================

-- A. Títulos trocados
SELECT 'A. título de informação em constatação' sinal, 'RAI-P' doc, p.item_trabalho_id item, c.id, LEFT(c.titulo, 70) titulo
  FROM relatorio_constatacao c JOIN relatorio_preliminar p ON p.id = c.relatorio_preliminar_id
 WHERE c.titulo REGEXP '^\\s*informa'
UNION ALL
SELECT 'A. título de informação em constatação', 'NA-P', p.item_trabalho_id, c.id, LEFT(c.titulo, 70)
  FROM nota_preliminar_constatacao c JOIN nota_preliminar p ON p.id = c.nota_preliminar_id
 WHERE c.titulo REGEXP '^\\s*informa'
UNION ALL
SELECT 'A. título de constatação em informação', 'RAI-P', p.item_trabalho_id, i.id, LEFT(i.titulo, 70)
  FROM relatorio_informacao_preliminar i JOIN relatorio_preliminar p ON p.id = i.relatorio_preliminar_id
 WHERE i.titulo REGEXP '^\\s*constata'
UNION ALL
SELECT 'A. título de constatação em informação', 'NA-P', p.item_trabalho_id, i.id, LEFT(i.titulo, 70)
  FROM nota_preliminar_informacao i JOIN nota_preliminar p ON p.id = i.nota_preliminar_id
 WHERE i.titulo REGEXP '^\\s*constata';

-- B. Final com mais constatações que o preliminar do mesmo item (o preliminar pode ter perdido uma;
--    também acontece quando a equipe acrescenta constatações no final, por isso é só suspeita)
SELECT 'B. final com mais constatações que o preliminar' sinal, par, item, no_preliminar, no_final FROM (
  SELECT 'RAI' par, p.item_trabalho_id item,
         (SELECT COUNT(*) FROM relatorio_constatacao c WHERE c.relatorio_preliminar_id = p.id) no_preliminar,
         (SELECT COUNT(*) FROM relatorio_constatacao_final c WHERE c.relatorio_final_id = f.id) no_final
    FROM relatorio_preliminar p JOIN relatorio_final f ON f.item_trabalho_id = p.item_trabalho_id
  UNION ALL
  SELECT 'NA', p.item_trabalho_id,
         (SELECT COUNT(*) FROM nota_preliminar_constatacao c WHERE c.nota_preliminar_id = p.id),
         (SELECT COUNT(*) FROM nota_final_constatacao c WHERE c.nota_final_id = f.id)
    FROM nota_preliminar p JOIN nota_final f ON f.item_trabalho_id = p.item_trabalho_id
) x WHERE no_final > no_preliminar;