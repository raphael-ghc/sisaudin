package sisaudin.config;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * NA-P não gravava recomendação nova (10/12/2026): a tabela nota_preliminar_recomendacao tem uma coluna antiga
 * constatacao_id, NOT NULL e sem valor padrão, que a entidade não usa (a ligação é nota_preliminar_constatacao_id).
 * Todo INSERT de recomendação falhava com "Field 'constatacao_id' doesn't have a default value" e o salvamento
 * inteiro da nota (constatações, informações, anexos) era desfeito.
 *
 * Esta etapa deixa a coluna aceitar nulo. A coluna não é apagada (as linhas antigas têm 0 nela). Se a coluna
 * não existir ou já aceitar nulo, só registra. Roda uma vez, registrada em sisaudin_migracao.
 */
@Component
@Order(110)
public class NotaPreliminarRecomendacaoMigration implements CommandLineRunner {

    private static final String LOG = "[NotaPreliminarRecomendacaoMigration] ";
    private static final String NOME = "2026-12-nota-preliminar-recomendacao-constatacao-id-nulo";

    @Autowired
    private JdbcTemplate jdbc;

    @Override
    public void run(String... args) {
        try {
            jdbc.execute("CREATE TABLE IF NOT EXISTS sisaudin_migracao (" +
                    "nome VARCHAR(120) NOT NULL PRIMARY KEY, executada_em DATETIME, resumo TEXT)");
            Integer feita = jdbc.queryForObject("SELECT COUNT(*) FROM sisaudin_migracao WHERE nome = ?", Integer.class, NOME);
            if (feita != null && feita > 0) return;

            String resumo;
            Integer obrigatoria = jdbc.queryForObject(
                    "SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() " +
                    "AND table_name = 'nota_preliminar_recomendacao' AND column_name = 'constatacao_id' AND is_nullable = 'NO'",
                    Integer.class);
            if (obrigatoria != null && obrigatoria > 0) {
                jdbc.execute("ALTER TABLE nota_preliminar_recomendacao MODIFY COLUMN constatacao_id BIGINT NULL");
                resumo = "coluna nota_preliminar_recomendacao.constatacao_id passou a aceitar nulo";
            } else {
                resumo = "coluna antiga ausente ou já aceita nulo; nada a fazer";
            }
            // ALTER TABLE no MySQL confirma sozinho; o registro vem depois para não marcar feito o que falhou.
            jdbc.update("INSERT INTO sisaudin_migracao (nome, executada_em, resumo) VALUES (?, NOW(), ?)", NOME, resumo);
            System.out.println(LOG + NOME + ": " + resumo);
        } catch (Exception e) {
            System.err.println(LOG + NOME + " falhou e será tentada de novo na próxima subida: " + e.getMessage());
            e.printStackTrace();
        }
    }
}
