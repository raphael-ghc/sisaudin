package sisaudin.service.cadastroBasico;

import sisaudin.model.cadastroBasico.ItemTrabalho;
import sisaudin.model.cadastroBasico.Planejamento;

/**
 * Textos padrão do RAI/REAI, do modelo "Modelo_RAI xx.xx_versão final" (lista em docs/textos-padrao-rai-reai.md).
 *
 * Entram só na criação do relatório (preliminar, ou final sem preliminar); o final criado a partir do
 * preliminar copia os textos dele. Depois de criado, o texto é do auditor: nada aqui é reaplicado.
 *
 * Partes entre colchetes ("[...]") são marcadores: a prévia e o PDF os destacam enquanto não forem
 * substituídos (frontend/src/utils/marcadores.js). Os que têm dado no item ou no Planejamento já saem
 * preenchidos; os demais ficam para o auditor.
 */
public final class TextosPadraoRelatorio {

    private TextosPadraoRelatorio() {
    }

    /** Textos dos campos do relatório, já com os marcadores conhecidos preenchidos. */
    public record Textos(
            String introducao,
            String planTextoInicial,
            String planObjetivo,
            String planRiscos,
            String planEscopo,
            String planLimitacoes,
            String planCriterios,
            String planProcedimentos,
            String planAmostra,
            String preliminaresTextoInicial,
            String constatacoesTextoInicial,
            String consideracoes) {
    }

    /**
     * @param item         item de trabalho do relatório; null no relatório criado sem item (marcadores ficam abertos)
     * @param especial     true = REAI (item Extra PAINT), false = RAI (item PAINT)
     * @param planejamento Planejamento do item, ou null; dele vêm riscos, escopo e amostra
     */
    public static Textos gerar(ItemTrabalho item, boolean especial, Planejamento planejamento) {
        return new Textos(
                introducao(item, especial),
                "<p>Neste capítulo detalhamos o planejamento, especificando os objetivos, os riscos envolvidos, o escopo, "
                        + "os critérios legais e de referência, os principais procedimentos e a seleção da amostra nesta Auditoria.</p>",
                objetivo(item),
                riscos(planejamento),
                escopo(planejamento),
                "<p>O objetivo da presente Auditoria foi plenamente alcançado, dentro do escopo previamente definido. "
                        + "Não houve qualquer restrição à atuação da Equipe de Auditoria, tendo sido disponibilizados, "
                        + "de forma tempestiva, as informações, processos e documentos disponíveis.</p>",
                "<p>Utilizou-se como critérios legais e de referência de auditoria, os seguintes normativos:</p>"
                        + "<ul><li>[normativo];</li><li>[normativo]; e</li><li>[normativo].</li></ul>",
                "<p>As principais técnicas e procedimentos de auditoria utilizados foram os seguintes:</p>"
                        + "<ol><li>[técnica];</li><li>[técnica]; e</li><li>[técnica].</li></ol>",
                amostra(planejamento),
                "<p>A fim de melhor elucidar, abordaremos informações gerais consideradas relevantes e que deram suporte "
                        + "à execução deste trabalho de auditoria.</p>",
                "<p>Considerando os fatos identificados, através das técnicas e procedimentos aplicados às questões de "
                        + "auditoria elencadas no Programa de Trabalho, contidas no escopo deste relatório, apresentamos as "
                        + "constatações e as respectivas recomendações, que visam aprimorar os processos operacionais e os "
                        + "controles internos, procurando mitigar, dessa forma, os riscos envolvidos.</p>",
                "<p>[Desenvolver aqui um ou dois parágrafos que possam concluir o assunto tratado neste trabalho.]</p>"
                        + "<p>Assim, propõe-se o encaminhamento do presente relatório à [gerência(s) destinatária(s)] "
                        + "para a apreciação e/ou adoção do Plano de Ação proposto (Anexo A).</p>");
    }

    private static String introducao(ItemTrabalho item, boolean especial) {
        String ano = item != null ? valor(item.getAnoReferencia(), "[ano]") : "[ano]";
        String numero = "[nº do item]";
        if (item != null && temTexto(item.getNumeroReferencia())) {
            String n = item.getNumeroReferencia().trim();
            numero = escapar(n.length() < 2 ? "0" + n : n);
        }
        String macroprocesso = item != null && item.getMacroprocesso() != null
                ? valor(item.getMacroprocesso().getNome(), "[macroprocesso]") : "[macroprocesso]";
        String objeto = item != null ? valor(item.getObjetoAuditado(), "[objeto auditado]") : "[objeto auditado]";
        String tipoItem = especial ? "Extra PAINT" : "PAINT";

        return "<p>Este trabalho visa atender o <strong>item " + tipoItem + " " + ano + "/" + numero + "</strong>, "
                + "do Grupo Hospitalar Conceição S.A. (GHC) e suas filiais, e versa sobre o macroprocesso e tema "
                + "\"<strong>" + macroprocesso + ": " + objeto + "</strong>\".</p>"
                + "<p>[Desenvolver aqui um ou dois parágrafos que possam introduzir o assunto que será objeto de auditoria.]</p>"
                + "<p>[Inserir neste parágrafo um resumo dos achados neste trabalho.]</p>"
                + "<p>Importante ressaltar que a Auditoria tem como foco principal os riscos organizacionais que possam vir "
                + "a causar algum prejuízo aos objetivos do GHC, inclusive riscos legais e de imagem, o que vem a dialogar "
                + "com a área de conformidade.</p>"
                + "<p>No <strong>Capítulo 2</strong> apresentamos o <u>planejamento da auditoria</u>, a partir dos "
                + "principais riscos identificados.</p>"
                + "<p>No <strong>Capítulo 3</strong> apresentamos algumas <u>informações preliminares</u>, que são "
                + "essenciais para compreensão do objeto auditado.</p>"
                + "<p>No <strong>Capítulo 4</strong> detalhamos as <u>constatações de auditoria e suas respectivas "
                + "recomendações</u>, visando o cumprimento da legislação, o aprimoramento dos processos operacionais e "
                + "dos controles internos, atenuando, dessa forma, os riscos envolvidos.</p>"
                + "<p>No <strong>Capítulo 5</strong> apresentamos as <u>considerações finais</u> desta Auditoria Interna.</p>"
                + "<p>O <strong>Anexo A</strong> traz o <strong>\"Plano de Ação\"</strong>, contendo as respectivas "
                + "recomendações para mitigar e/ou eliminar as falhas e ou fragilidades apontadas, bem como os prazos de "
                + "implementação sugeridos à(s) área(s).</p>";
    }

    private static String objetivo(ItemTrabalho item) {
        String objetivo = "[objetivo da auditoria]";
        if (item != null && temTexto(item.getObjetivoAuditoria())) {
            String t = item.getObjetivoAuditoria().trim();
            if (t.endsWith(".")) t = t.substring(0, t.length() - 1).trim();
            // "foi Avaliar..." -> "foi avaliar...": só a primeira letra, e só quando a segunda já é minúscula (sigla fica)
            if (t.length() > 1 && Character.isUpperCase(t.charAt(0)) && Character.isLowerCase(t.charAt(1))) {
                t = Character.toLowerCase(t.charAt(0)) + t.substring(1);
            }
            objetivo = escapar(t);
        }
        return "<p>O objetivo da auditoria no presente trabalho foi " + objetivo + ".</p>";
    }

    private static String riscos(Planejamento plan) {
        String abertura = "<p>A partir do estudo dos principais objetivos e fluxos, identificamos os seguintes riscos, "
                + "que serão objeto de atuação desta Auditoria:</p>";
        if (plan != null && temTexto(plan.getPrincipaisRiscos())) {
            return abertura + plan.getPrincipaisRiscos();
        }
        return abertura + "<ul><li>[risco];</li><li>[risco]; e</li><li>[risco].</li></ul>";
    }

    private static String escopo(Planejamento plan) {
        if (plan != null && temTexto(plan.getEscopo())) {
            return plan.getEscopo();
        }
        return "<p>[escopo da auditoria]</p>";
    }

    private static String amostra(Planejamento plan) {
        String fixo = "<p>Informamos que os dados e procedimentos da seleção da amostra se encontram em planilhas "
                + "constantes nas pastas de papéis de trabalho do presente relatório.</p>";
        if (plan != null && temTexto(plan.getAmostra())) {
            return plan.getAmostra() + fixo;
        }
        return "<p>Os trabalhos da auditoria foram realizados [período].</p>" + fixo;
    }

    private static String valor(String texto, String marcador) {
        return temTexto(texto) ? escapar(texto.trim()) : marcador;
    }

    private static boolean temTexto(String texto) {
        // Campo de editor vazio costuma chegar como "<p></p>" ou "<p><br></p>"
        return texto != null && !texto.replaceAll("<[^>]*>", "").replace("&nbsp;", "").trim().isEmpty();
    }

    private static String escapar(String texto) {
        return texto.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;");
    }
}
