-- =====================================================================================
-- Verificação (só leitura): notas de auditoria finais (NA-F) criadas com o defeito de antes de 24/11.
--
-- O defeito: a NA-F era criada copiando o RAI-P do item, e não a NA-P. Como item com nota não tem
-- RAI-P, a NA-F nascia vazia (sem introdução, informações e constatações) e sem número nem ano.
-- A correção vale para as NA-F criadas daqui em diante. As já criadas ficam como estão: podem ter
-- sido preenchidas à mão depois, e só a área sabe se o conteúdo atual é o certo.
--
-- Como rodar:
--   Get-Content -Raw -Encoding UTF8 verificar-nota-final.sql |
--     & "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -uroot -p sisaudin_novo_v10 --default-character-set=utf8mb4 -t
-- =====================================================================================

SELECT f.id nota_final, f.item_trabalho_id item,
       CONCAT(LPAD(p.numero, 2, '0'), '/', p.ano) numero_na_p,
       IF(f.numero IS NULL, 'SEM NÚMERO', CONCAT(LPAD(f.numero, 2, '0'), '/', f.ano)) numero_na_f,
       IF(f.introducao IS NULL OR f.introducao = '', 'vazia', 'preenchida') introducao_na_f,
       (SELECT COUNT(*) FROM nota_preliminar_informacao i WHERE i.nota_preliminar_id = p.id) info_p,
       (SELECT COUNT(*) FROM nota_final_informacao i WHERE i.nota_final_id = f.id) info_f,
       (SELECT COUNT(*) FROM nota_preliminar_constatacao c WHERE c.nota_preliminar_id = p.id) const_p,
       (SELECT COUNT(*) FROM nota_final_constatacao c WHERE c.nota_final_id = f.id) const_f
  FROM nota_final f
  LEFT JOIN nota_preliminar p ON p.item_trabalho_id = f.item_trabalho_id
 WHERE f.numero IS NULL
    OR p.id IS NULL
    OR ((f.introducao IS NULL OR f.introducao = '')
        AND NOT EXISTS (SELECT 1 FROM nota_final_constatacao c WHERE c.nota_final_id = f.id)
        AND NOT EXISTS (SELECT 1 FROM nota_final_informacao i WHERE i.nota_final_id = f.id))
 ORDER BY f.id;

-- Para cada linha, a área decide:
--   * NA-F ainda vazia e sem uso: excluir pela lista de itens e criar de novo (agora vem da NA-P).
--   * NA-F já preenchida à mão, só sem número: acertar o número igual ao da NA-P. Exemplo (conferir antes):
--       UPDATE nota_final f JOIN nota_preliminar p ON p.item_trabalho_id = f.item_trabalho_id
--          SET f.numero = p.numero, f.ano = p.ano
--        WHERE f.id = <id da NA-F> AND f.numero IS NULL;
