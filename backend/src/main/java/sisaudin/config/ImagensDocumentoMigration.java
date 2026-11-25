package sisaudin.config;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import sisaudin.service.ImagemDocumentoService;

import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.function.Supplier;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Imagens dos campos de texto (entrega de 19/11/2026; plano em docs/alteracoes-2026-11-19/).
 * Roda na subida do backend; cada etapa roda uma vez e fica registrada em sisaudin_migracao.
 *
 * 1. Colunas TEXT (limite de 64 KB) que recebem texto com formatação passam a LONGTEXT:
 *    solicitacao.orientacoes_gerais, solicitacao.informacoes_solicitadas e comunicacao.orientacoes_gerais.
 *    (O ddl-auto=update do Hibernate não muda o tipo de uma coluna que já existe.)
 * 2. Toda imagem em base64 dentro de um {@code <img src="data:image/...">} gravado no banco vira arquivo em
 *    uploads/imagens/ (nome = SHA-256 do conteúdo) e o texto passa a guardar "/uploads/imagens/...".
 *    Percorre todas as colunas de texto das tabelas que têm coluna "id". Imagem que não decodifica ou de
 *    tipo não aceito (ex.: SVG) fica como está. Nenhuma imagem é apagada: o conteúdo só muda de lugar.
 *
 * Faça backup do banco e da pasta uploads antes da primeira subida.
 */
@Component
@Order(110)
public class ImagensDocumentoMigration implements CommandLineRunner {

    private static final String LOG = "[ImagensDocumentoMigration] ";

    // src="data:image/png;base64,...." (aspas simples ou duplas)
    private static final Pattern IMG_BASE64 = Pattern.compile(
            "(src\\s*=\\s*)([\"'])data:(image/[a-zA-Z0-9.+-]+);base64,([^\"']+)\\2",
            Pattern.CASE_INSENSITIVE);

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private ImagemDocumentoService imagemService;

    @Override
    public void run(String... args) {
        jdbc.execute("CREATE TABLE IF NOT EXISTS sisaudin_migracao (" +
                "nome VARCHAR(120) NOT NULL PRIMARY KEY, executada_em DATETIME, resumo TEXT)");
        etapa("2026-11-colunas-texto-longtext", this::colunasTextParaLongtext);
        etapa("2026-11-imagens-base64-para-arquivo", this::imagensParaArquivo);
    }

    private void etapa(String nome, Supplier<String> acao) {
        Integer feita = jdbc.queryForObject("SELECT COUNT(*) FROM sisaudin_migracao WHERE nome = ?", Integer.class, nome);
        if (feita != null && feita > 0) return;
        try {
            String resumo = acao.get();
            jdbc.update("INSERT INTO sisaudin_migracao (nome, executada_em, resumo) VALUES (?, NOW(), ?)", nome, resumo);
            System.out.println(LOG + nome + ": " + resumo);
        } catch (Exception e) {
            System.err.println(LOG + nome + " falhou e será tentada de novo na próxima subida: " + e.getMessage());
            e.printStackTrace();
        }
    }

    // 1 -------------------------------------------------------------------------------------------

    private String colunasTextParaLongtext() {
        String[][] colunas = {
                {"solicitacao", "orientacoes_gerais"},
                {"solicitacao", "informacoes_solicitadas"},
                {"comunicacao", "orientacoes_gerais"},
        };
        StringBuilder resumo = new StringBuilder();
        for (String[] c : colunas) {
            List<String> tipo = jdbc.queryForList(
                    "SELECT DATA_TYPE FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?",
                    String.class, c[0], c[1]);
            if (tipo.isEmpty()) {
                resumo.append(c[0]).append('.').append(c[1]).append(": ausente; ");
            } else if ("text".equalsIgnoreCase(tipo.get(0))) {
                jdbc.execute("ALTER TABLE `" + c[0] + "` MODIFY `" + c[1] + "` LONGTEXT");
                resumo.append(c[0]).append('.').append(c[1]).append(": TEXT -> LONGTEXT; ");
            } else {
                resumo.append(c[0]).append('.').append(c[1]).append(": já era ").append(tipo.get(0)).append("; ");
            }
        }
        return resumo.toString().trim();
    }

    // 2 -------------------------------------------------------------------------------------------

    private String imagensParaArquivo() {
        List<Map<String, Object>> colunas = jdbc.queryForList(
                "SELECT c.TABLE_NAME AS tabela, c.COLUMN_NAME AS coluna FROM information_schema.COLUMNS c " +
                "JOIN information_schema.TABLES t ON t.TABLE_SCHEMA = c.TABLE_SCHEMA AND t.TABLE_NAME = c.TABLE_NAME " +
                "WHERE c.TABLE_SCHEMA = DATABASE() AND t.TABLE_TYPE = 'BASE TABLE' " +
                "AND c.DATA_TYPE IN ('text', 'mediumtext', 'longtext') " +
                "AND EXISTS (SELECT 1 FROM information_schema.COLUMNS k WHERE k.TABLE_SCHEMA = c.TABLE_SCHEMA " +
                "            AND k.TABLE_NAME = c.TABLE_NAME AND k.COLUMN_NAME = 'id')");

        int linhas = 0, imagens = 0, mantidas = 0;
        StringBuilder porColuna = new StringBuilder();
        for (Map<String, Object> col : colunas) {
            String tabela = (String) col.get("tabela");
            String coluna = (String) col.get("coluna");
            String t = "`" + tabela + "`", c = "`" + coluna + "`";
            List<Object> ids = jdbc.queryForList(
                    "SELECT id FROM " + t + " WHERE " + c + " LIKE '%data:image/%;base64,%'", Object.class);
            int linhasColuna = 0, imagensColuna = 0;
            for (Object id : ids) {
                String texto = jdbc.queryForObject("SELECT " + c + " FROM " + t + " WHERE id = ?", String.class, id);
                if (texto == null) continue;
                Matcher m = IMG_BASE64.matcher(texto);
                StringBuilder novo = new StringBuilder();
                int trocadas = 0;
                while (m.find()) {
                    String substituto = m.group(0);
                    try {
                        byte[] bytes = Base64.getMimeDecoder().decode(m.group(4));
                        String url = imagemService.gravar(bytes, m.group(3));
                        substituto = m.group(1) + m.group(2) + url + m.group(2);
                        trocadas++;
                    } catch (Exception e) {
                        mantidas++;
                    }
                    m.appendReplacement(novo, Matcher.quoteReplacement(substituto));
                }
                m.appendTail(novo);
                if (trocadas > 0) {
                    jdbc.update("UPDATE " + t + " SET " + c + " = ? WHERE id = ?", novo.toString(), id);
                    linhasColuna++;
                    imagensColuna += trocadas;
                }
            }
            if (linhasColuna > 0) {
                porColuna.append(tabela).append('.').append(coluna).append('=').append(imagensColuna).append("; ");
                linhas += linhasColuna;
                imagens += imagensColuna;
            }
        }
        return imagens + " imagem(ns) gravada(s) como arquivo em " + linhas + " registro(s); "
                + mantidas + " mantida(s) em base64 (tipo não aceito ou conteúdo inválido). " + porColuna.toString().trim();
    }
}
