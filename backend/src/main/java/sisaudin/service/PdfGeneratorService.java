package sisaudin.service;

import com.microsoft.playwright.*;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDFont;
import org.apache.pdfbox.pdmodel.font.PDType0Font;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.apache.pdfbox.pdmodel.graphics.image.PDImageXObject;
import org.apache.pdfbox.text.PDFTextStripper;
import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.jsoup.nodes.Element;
import org.jsoup.select.Elements;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import jakarta.annotation.PreDestroy;

/**
 * Gera o PDF oficial dos documentos (decisões da área de 18/11/2026;
 * plano em docs/alteracoes-2026-11-18/PLANO-PDF-DOCUMENTOS.md).
 *
 * <ul>
 *   <li>O HTML chega da tela com todo o CSS da página; aqui não se força fonte nem tamanho.</li>
 *   <li>O Chromium (Playwright) desenha o conteúdo com as margens da folha timbrada.</li>
 *   <li>O PDFBox desenha a folha timbrada: logotipo no cabeçalho; no rodapé, o texto da
 *       esquerda (ex.: "Versão Preliminar"), "Página X de Y" à direita e a faixa www.ghc.com.br.
 *       A capa ({@code .capa-page}) fica sem cabeçalho e sem rodapé; as páginas antes do
 *       início da numeração (capa e nota introdutória) contam, mas não mostram o número.</li>
 *   <li>Sumário: cada item ({@code .toc-link href="#id"}) aponta para o título pelo id; a página
 *       é descoberta numa primeira geração e escrita na segunda, com as mesmas margens.</li>
 * </ul>
 */
@Service
public class PdfGeneratorService {

    // Margens do conteúdo (mm). Precisam bater com o @page de frontend/src/styles/documento.css.
    // Laterais de 15 mm (decisão de 26/11; antes, 30/20 mm da ABNT, de 19/11); topo e base da folha
    // timbrada (o logotipo vai até ~22 mm do topo e o rodapé fica entre ~15 e ~20 mm da base).
    private static final String MARGEM_TOPO = "30mm";
    private static final String MARGEM_ESQUERDA = "15mm";
    private static final String MARGEM_DIREITA = "15mm";
    private static final String MARGEM_BASE = "26mm";
    private static final String MARGEM_BASE_COM_NOTAS = "55mm";
    private static final String MARGEM_CAPA = "15mm";

    // Geometria da folha timbrada (pontos; 1 mm = 2,835 pt), medida na folha timbrada oficial.
    private static final float LOGO_X = 80f;
    private static final float LOGO_TOPO = 18f;
    private static final float LOGO_LARGURA = 435f;
    private static final float FAIXA_LARGURA = 372f;   // alinhada à direita, encostada na borda
    private static final float FAIXA_TOPO_DA_BASE = 43f; // topo da faixa, medido da borda inferior
    private static final float TEXTO_RODAPE_BASE = 51f;  // linha de base do texto do rodapé
    private static final float TEXTO_RODAPE_TAMANHO = 9f;
    private static final float MARGEM_ESQUERDA_PT = 42.52f; // 15 mm (igual a MARGEM_ESQUERDA)
    private static final float MARGEM_DIREITA_PT = 42.52f;  // 15 mm (igual a MARGEM_DIREITA)
    private static final float NOTA_TAMANHO = 10f;          // nota de rodapé em 10 (ABNT)
    private static final float NOTA_ENTRELINHA = 12f;

    private static final String SELETOR_INICIO_NUMERACAO = "[data-pdf-inicio-numeracao], #page-sumario";
    private static final String MARCA_NUMERACAO = "@@NUM_INICIO@@";
    private static final java.util.regex.Pattern PADRAO_MARCA =
            java.util.regex.Pattern.compile("@@(?:MK\\d+|FN_MK\\d+|NUM_INICIO)@@");

    /** Documentos com sumário (RAI, REAI, notas, parecer). */
    public byte[] gerarPdfComSumario(String htmlContent, String docName, String docVersion) throws IOException {
        return gerar(htmlContent, docVersion);
    }

    /** Documentos sem sumário (SAI, OS, CA, Planejamento). Mesmo processo: sem itens de sumário, só uma geração. */
    public byte[] gerarPdfSemSumario(String htmlContent, String docName, String docVersion) throws IOException {
        return gerar(htmlContent, docVersion);
    }

    private byte[] gerar(String htmlContent, String rodapeEsquerda) throws IOException {
        Document doc = Jsoup.parse(htmlContent);
        // Sem "embelezar" o HTML: as quebras de linha e recuos que o Jsoup acrescenta entre as tags
        // aparecem como linhas em branco nos textos com white-space: pre-line (SAI, OS, CA).
        doc.outputSettings().prettyPrint(false);

        // Elementos que só servem para a tela (logotipo/faixa desenhados na prévia).
        doc.select(".timbrado-tela").remove();

        boolean temCapa = doc.selectFirst(".capa-page") != null;

        // --- Notas de rodapé: textos saem do fim do documento e vão para a página de cada chamada ---
        Map<String, String> textosNotas = new HashMap<>();
        Element containerNotas = doc.selectFirst(".editor-footnotes");
        if (containerNotas != null) {
            for (Element nota : containerNotas.select("div")) {
                String texto = nota.text().trim();
                int fecha = texto.indexOf("]");
                if (fecha != -1 && fecha < texto.length() - 1) {
                    String numero = texto.substring(1, fecha).replaceAll("[\\[\\]]", "").trim();
                    textosNotas.put(numero, texto.substring(fecha + 1).trim());
                }
            }
        }
        doc.select(".editor-footnotes").remove();

        Elements chamadasNotas = doc.select("sup.footnote-ref");
        boolean temNotas = !chamadasNotas.isEmpty();
        int totalMarcasNotas = 0;
        for (Element ref : chamadasNotas) {
            String numero = ref.text().replaceAll("[\\[\\]]", "").trim();
            String marca = "@@FN_MK" + totalMarcasNotas + "@@";
            ref.after(marcaInvisivel("pdf-fn-marker", marca));
            ref.attr("data-fn-marker", marca);
            ref.attr("data-fn-content", textosNotas.getOrDefault(numero, ref.attr("title")));
            ref.attr("data-fn-num", numero);
            totalMarcasNotas++;
        }

        // --- Sumário: liga cada item ao título pelo href="#id" (texto só como último recurso) ---
        int totalMarcasSumario = 0;
        for (Element item : doc.select(".toc-item")) {
            Element alvo = null;
            Element link = item.selectFirst("a[href^=#]");
            if (link != null) {
                String id = link.attr("href").substring(1);
                if (!id.isEmpty()) alvo = doc.getElementById(id);
            }
            if (alvo == null) alvo = procurarTituloPorTexto(doc, item);
            if (alvo != null && item.selectFirst(".toc-page-num") != null) {
                String marca = "@@MK" + totalMarcasSumario + "@@";
                alvo.prepend(marcaInvisivel("pdf-marker", marca));
                item.attr("data-marker", marca);
                totalMarcasSumario++;
            }
        }

        // --- Início da numeração visível (o sumário, quando existe) ---
        Element inicioNumeracao = doc.selectFirst(SELETOR_INICIO_NUMERACAO);
        if (inicioNumeracao != null) {
            inicioNumeracao.prepend(marcaInvisivel("pdf-num-marker", MARCA_NUMERACAO));
        }

        aplicarMargens(doc, temNotas);

        boolean precisaMapear = totalMarcasSumario > 0 || temNotas || inicioNumeracao != null;
        Map<String, Integer> paginaDaMarca = new HashMap<>();
        if (precisaMapear) {
            // 1ª geração: descobrir em que página caiu cada marca.
            byte[] previa = renderizar(doc.outerHtml(), temNotas);
            paginaDaMarca = mapearMarcas(previa);

            for (Element item : doc.select(".toc-item[data-marker]")) {
                Integer pagina = paginaDaMarca.get(item.attr("data-marker"));
                Element numero = item.selectFirst(".toc-page-num");
                if (pagina != null && numero != null) numero.text(String.valueOf(pagina));
            }
        }

        // Notas por página (antes de limpar as marcas).
        Map<Integer, List<String>> notasPorPagina = new HashMap<>();
        for (Element ref : doc.select("sup.footnote-ref[data-fn-marker]")) {
            Integer pagina = paginaDaMarca.get(ref.attr("data-fn-marker"));
            if (pagina != null) {
                notasPorPagina.computeIfAbsent(pagina, k -> new ArrayList<>())
                        .add("[" + ref.attr("data-fn-num") + "] " + ref.attr("data-fn-content"));
            }
        }
        int primeiraPaginaNumerada = 1;
        if (inicioNumeracao != null) {
            primeiraPaginaNumerada = paginaDaMarca.getOrDefault(MARCA_NUMERACAO, 1);
        } else if (temCapa) {
            primeiraPaginaNumerada = 2;
        }

        // 2ª geração (ou única), sem as marcas e com as mesmas margens.
        doc.select(".pdf-marker, .pdf-fn-marker, .pdf-num-marker").remove();
        byte[] pdf = renderizar(doc.outerHtml(), temNotas);

        return desenharFolhaTimbrada(pdf, rodapeEsquerda, temCapa, primeiraPaginaNumerada, notasPorPagina);
    }

    private static String marcaInvisivel(String classe, String marca) {
        return "<span class='" + classe + "' style='color: white; font-size: 4px;'>" + marca + "</span>";
    }

    /** Busca antiga, por texto, para itens de sumário sem href. */
    private static Element procurarTituloPorTexto(Document doc, Element item) {
        Element titulo = item.selectFirst(".toc-title");
        if (titulo == null) return null;
        String texto = titulo.text().trim().toUpperCase();
        if (texto.isEmpty()) return null;
        for (Element h : doc.select("h1, h2, h3, h4, h5, h6")) {
            if (!h.hasClass("toc-title") && h.text().toUpperCase().contains(texto)) return h;
        }
        return null;
    }

    /**
     * Margens da folha timbrada; vencem as margens que as telas ainda declaram no próprio CSS.
     * Sem "size" aqui: o A4 retrato vem do documento.css e do setFormat("A4"). Um size nesta
     * regra (a última do documento) anula, no Chromium, o "size: A4 landscape" das páginas
     * nomeadas (Plano de Ação do RAI/REAI e das notas, Matriz de Planejamento), que saíam em retrato.
     */
    private static void aplicarMargens(Document doc, boolean temNotas) {
        String base = temNotas ? MARGEM_BASE_COM_NOTAS : MARGEM_BASE;
        doc.head().append("<style>" +
                "@page { margin: " + MARGEM_TOPO + " " + MARGEM_DIREITA + " " + base + " " + MARGEM_ESQUERDA + " !important; }" +
                "@page capa { margin: " + MARGEM_CAPA + " !important; }" +
                "</style>");
    }

    private Map<String, Integer> mapearMarcas(byte[] pdf) throws IOException {
        Map<String, Integer> paginas = new HashMap<>();
        try (PDDocument documento = Loader.loadPDF(pdf)) {
            PDFTextStripper leitor = new PDFTextStripper();
            for (int i = 1; i <= documento.getNumberOfPages(); i++) {
                leitor.setStartPage(i);
                leitor.setEndPage(i);
                java.util.regex.Matcher m = PADRAO_MARCA.matcher(leitor.getText(documento));
                while (m.find()) paginas.putIfAbsent(m.group(), i);
            }
        }
        return paginas;
    }

    // ------------------------------------------------------------------
    // Chromium (Playwright) aberto uma vez e reaproveitado entre gerações.
    // O Playwright não aceita uso por várias threads: tudo roda numa thread só.
    // ------------------------------------------------------------------

    private final ExecutorService threadDoNavegador = Executors.newSingleThreadExecutor(r -> {
        Thread t = new Thread(r, "pdf-chromium");
        t.setDaemon(true);
        return t;
    });
    private Playwright playwright;   // só acessados na thread "pdf-chromium"
    private Browser navegador;

    private Browser navegadorAberto() {
        if (navegador == null || !navegador.isConnected()) {
            fecharNavegador();
            playwright = Playwright.create(new Playwright.CreateOptions().setEnv(new HashMap<>(System.getenv())));
            navegador = playwright.chromium().launch(new BrowserType.LaunchOptions().setHeadless(true));
        }
        return navegador;
    }

    private void fecharNavegador() {
        try { if (navegador != null) navegador.close(); } catch (Exception ignorado) { }
        try { if (playwright != null) playwright.close(); } catch (Exception ignorado) { }
        navegador = null;
        playwright = null;
    }

    @PreDestroy
    public void encerrar() {
        try {
            threadDoNavegador.submit(this::fecharNavegador).get(20, TimeUnit.SECONDS);
        } catch (Exception ignorado) { }
        threadDoNavegador.shutdownNow();
    }

    private byte[] renderizar(String html, boolean temNotas) {
        try {
            return threadDoNavegador.submit(() -> {
                try {
                    return renderizarNaThread(html, temNotas);
                } catch (RuntimeException primeiraFalha) {
                    // navegador travado ou fechado: abre de novo e tenta uma vez
                    fecharNavegador();
                    return renderizarNaThread(html, temNotas);
                }
            }).get(5, TimeUnit.MINUTES);
        } catch (java.util.concurrent.ExecutionException e) {
            Throwable causa = e.getCause() != null ? e.getCause() : e;
            throw new IllegalStateException("Falha ao gerar o PDF: " + causa.getMessage(), causa);
        } catch (Exception e) {
            throw new IllegalStateException("Falha ao gerar o PDF: " + e.getMessage(), e);
        }
    }

    private byte[] renderizarNaThread(String html, boolean temNotas) {
        try (BrowserContext contexto = navegadorAberto().newContext()) {
            Page page = contexto.newPage();
            page.setContent(html);
            page.waitForLoadState(com.microsoft.playwright.options.LoadState.NETWORKIDLE);
            page.evaluate("() => document.fonts ? document.fonts.ready : true");

            Page.PdfOptions opcoes = new Page.PdfOptions()
                    .setFormat("A4")
                    .setPreferCSSPageSize(true)
                    .setPrintBackground(true)
                    .setDisplayHeaderFooter(false)
                    .setMargin(new com.microsoft.playwright.options.Margin()
                            .setTop(MARGEM_TOPO)
                            .setBottom(temNotas ? MARGEM_BASE_COM_NOTAS : MARGEM_BASE)
                            .setLeft(MARGEM_ESQUERDA)
                            .setRight(MARGEM_DIREITA));
            return page.pdf(opcoes);
        }
    }

    // ------------------------------------------------------------------
    // Folha timbrada e notas de rodapé (PDFBox)
    // ------------------------------------------------------------------

    private byte[] desenharFolhaTimbrada(byte[] pdf, String rodapeEsquerda, boolean temCapa,
                                         int primeiraPaginaNumerada, Map<Integer, List<String>> notasPorPagina) throws IOException {
        try (PDDocument documento = Loader.loadPDF(pdf)) {
            PDImageXObject logo = carregarImagem(documento, "timbrado/cabecalho.png");
            PDImageXObject faixa = carregarImagem(documento, "timbrado/rodape.png");
            PDFont fonte = carregarFonte(documento);
            String textoEsquerda = rodapeEsquerda == null ? "" : rodapeEsquerda.trim();
            int total = documento.getNumberOfPages();

            for (int i = 1; i <= total; i++) {
                PDPage pagina = documento.getPage(i - 1);
                PDRectangle caixa = pagina.getMediaBox();
                float largura = caixa.getWidth();
                float altura = caixa.getHeight();

                try (PDPageContentStream cs = new PDPageContentStream(documento, pagina,
                        PDPageContentStream.AppendMode.APPEND, true, true)) {

                    boolean ehCapa = temCapa && i == 1;
                    if (!ehCapa) {
                        // Cabeçalho: logotipo centralizado (no retrato dá LOGO_X; na paisagem fica no meio)
                        if (logo != null) {
                            float alturaLogo = LOGO_LARGURA * logo.getHeight() / logo.getWidth();
                            float xLogo = Math.max(LOGO_X, (largura - LOGO_LARGURA) / 2f);
                            cs.drawImage(logo, xLogo, altura - LOGO_TOPO - alturaLogo, LOGO_LARGURA, alturaLogo);
                        }
                        // Rodapé: faixa www.ghc.com.br, encostada na borda direita
                        if (faixa != null) {
                            float alturaFaixa = FAIXA_LARGURA * faixa.getHeight() / faixa.getWidth();
                            cs.drawImage(faixa, largura - FAIXA_LARGURA, FAIXA_TOPO_DA_BASE - alturaFaixa, FAIXA_LARGURA, alturaFaixa);
                        }
                        // Rodapé: textos
                        cs.setNonStrokingColor(71 / 255f, 85 / 255f, 105 / 255f);
                        if (!textoEsquerda.isEmpty()) {
                            escrever(cs, fonte, TEXTO_RODAPE_TAMANHO, MARGEM_ESQUERDA_PT, TEXTO_RODAPE_BASE, textoEsquerda);
                        }
                        if (i >= primeiraPaginaNumerada) {
                            String numero = "Página " + i + " de " + total;
                            float w = larguraTexto(fonte, TEXTO_RODAPE_TAMANHO, numero);
                            escrever(cs, fonte, TEXTO_RODAPE_TAMANHO, largura - MARGEM_DIREITA_PT - w, TEXTO_RODAPE_BASE, numero);
                        }
                    }

                    List<String> notas = notasPorPagina.get(i);
                    if (notas != null && !notas.isEmpty()) {
                        desenharNotas(cs, fonte, largura, notas);
                    }
                }
            }

            ByteArrayOutputStream saida = new ByteArrayOutputStream();
            documento.save(saida);
            return saida.toByteArray();
        }
    }

    /** Notas de rodapé (10, espaço simples) na faixa entre o fim do texto (margem de 55 mm) e o rodapé da folha timbrada. */
    private void desenharNotas(PDPageContentStream cs, PDFont fonte, float largura, List<String> notas) throws IOException {
        float tamanho = NOTA_TAMANHO;
        float y = 140f;
        float limite = TEXTO_RODAPE_BASE + 14f;
        float larguraMax = largura - MARGEM_ESQUERDA_PT - MARGEM_DIREITA_PT;

        cs.setStrokingColor(200 / 255f, 200 / 255f, 200 / 255f);
        cs.moveTo(MARGEM_ESQUERDA_PT, y + 13f);
        cs.lineTo(MARGEM_ESQUERDA_PT + 150f, y + 13f);
        cs.stroke();
        cs.setNonStrokingColor(51 / 255f, 65 / 255f, 85 / 255f);

        for (String nota : notas) {
            for (String linha : quebrarLinhas(limparTexto(nota, fonte), fonte, tamanho, larguraMax)) {
                if (y < limite) return; // sem espaço: não invade o rodapé
                escrever(cs, fonte, tamanho, MARGEM_ESQUERDA_PT, y, linha);
                y -= NOTA_ENTRELINHA;
            }
            y -= 3f;
        }
    }

    private static void escrever(PDPageContentStream cs, PDFont fonte, float tamanho, float x, float y, String texto) throws IOException {
        try {
            fonte.encode(texto);
        } catch (IllegalArgumentException | IOException e) {
            // caractere que a fonte não tem: sai sem os caracteres inválidos
            texto = texto.replaceAll("[^\\x20-\\x7E\\u00A0-\\u00FF]", "");
        }
        cs.beginText();
        cs.setFont(fonte, tamanho);
        cs.newLineAtOffset(x, y);
        cs.showText(texto);
        cs.endText();
    }

    private static float larguraTexto(PDFont fonte, float tamanho, String texto) {
        try {
            return fonte.getStringWidth(texto) / 1000f * tamanho;
        } catch (Exception e) {
            return texto.length() * tamanho * 0.5f;
        }
    }

    private PDImageXObject carregarImagem(PDDocument documento, String recurso) {
        try (InputStream in = new ClassPathResource(recurso).getInputStream()) {
            return PDImageXObject.createFromByteArray(documento, in.readAllBytes(), recurso);
        } catch (IOException e) {
            System.err.println("Folha timbrada: imagem não encontrada (" + recurso + "): " + e.getMessage());
            return null;
        }
    }

    /** Calibri (Windows) ou Carlito (Linux, mesmas medidas); se nenhuma existir, Helvetica. */
    private PDFont carregarFonte(PDDocument documento) {
        String[] caminhos = {
                "C:/Windows/Fonts/calibri.ttf",
                "/usr/share/fonts/truetype/crosextra/Carlito-Regular.ttf",
                "/usr/share/fonts/crosextra/Carlito-Regular.ttf",
                "/usr/share/fonts/google-carlito/Carlito-Regular.ttf"
        };
        for (String caminho : caminhos) {
            File arquivo = new File(caminho);
            if (arquivo.isFile()) {
                try {
                    return PDType0Font.load(documento, arquivo);
                } catch (IOException e) {
                    System.err.println("Folha timbrada: não foi possível carregar a fonte " + caminho + ": " + e.getMessage());
                }
            }
        }
        return new PDType1Font(Standard14Fonts.FontName.HELVETICA);
    }

    /** Troca caracteres que a fonte não tem (a Helvetica padrão não tem travessões e aspas curvas). */
    private static String limparTexto(String texto, PDFont fonte) {
        if (texto == null) return "";
        String limpo = texto.replaceAll("[\\p{Cntrl}]", "");
        if (fonte instanceof PDType1Font) {
            limpo = limpo.replace('\u2013', '-').replace('\u2014', '-')
                    .replace('\u2018', '\'').replace('\u2019', '\'')
                    .replace('\u201C', '"').replace('\u201D', '"');
        }
        return limpo;
    }

    private static List<String> quebrarLinhas(String texto, PDFont fonte, float tamanho, float larguraMax) {
        List<String> linhas = new ArrayList<>();
        StringBuilder atual = new StringBuilder();
        for (String palavra : texto.split(" ")) {
            String teste = atual.length() > 0 ? atual + " " + palavra : palavra;
            if (larguraTexto(fonte, tamanho, teste) > larguraMax && atual.length() > 0) {
                linhas.add(atual.toString());
                atual = new StringBuilder(palavra);
            } else {
                atual = new StringBuilder(teste);
            }
        }
        if (atual.length() > 0) linhas.add(atual.toString());
        return linhas;
    }
}
