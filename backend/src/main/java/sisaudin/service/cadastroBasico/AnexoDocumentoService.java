package sisaudin.service.cadastroBasico;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import sisaudin.model.cadastroBasico.AnexoDocumento;
import sisaudin.repository.cadastroBasico.AnexoDocumentoRepository;
import sisaudin.dto.AnexoDocumentoDTO;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.rendering.ImageType;
import org.apache.pdfbox.rendering.PDFRenderer;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class AnexoDocumentoService {

    @Autowired
    private AnexoDocumentoRepository anexoDocumentoRepository;

    private final String UPLOAD_DIR = "uploads/";

    // Páginas de PDF anexado convertidas em imagem (14/12/2026): a prévia e o PDF do servidor mostram
    // o conteúdo do PDF como imagens (antes só listavam o nome). Guardadas em disco na 1ª conversão.
    private static final String PAGINAS_PDF_DIR = "uploads/paginas-pdf/";
    private static final float PAGINAS_PDF_DPI = 120f;

    public AnexoDocumentoDTO upload(MultipartFile file, Long itemTrabalhoId, String documento, String secao, String responsavel) throws IOException {
        String baseDir = UPLOAD_DIR + documento.replaceAll("[^a-zA-Z0-9_-]", "_") + "/item_" + itemTrabalhoId + "/" + secao.replaceAll("[^a-zA-Z0-9_-]", "_") + "/";
        Path uploadPath = Paths.get(baseDir);

        if (!Files.exists(uploadPath)) {
            Files.createDirectories(uploadPath);
        }

        String fileName = System.currentTimeMillis() + "_" + file.getOriginalFilename().replaceAll("[^a-zA-Z0-9\\.\\-_]", "_");
        Path filePath = uploadPath.resolve(fileName);
        Files.copy(file.getInputStream(), filePath, StandardCopyOption.REPLACE_EXISTING);

        AnexoDocumento anexo = new AnexoDocumento();
        anexo.setFileName(file.getOriginalFilename());
        anexo.setFileType(file.getContentType());
        anexo.setFilePath(filePath.toString());
        anexo.setDataHora(LocalDateTime.now());
        anexo.setResponsavel(responsavel != null && !responsavel.isEmpty() ? responsavel : "Auditor(a)");
        anexo.setItemTrabalhoId(itemTrabalhoId);
        anexo.setDocumento(documento);
        anexo.setSecao(secao);

        anexoDocumentoRepository.save(anexo);
        return toDTO(anexo);
    }

    public List<AnexoDocumentoDTO> getByItemTrabalhoAndDocumento(Long itemTrabalhoId, String documento) {
        return anexoDocumentoRepository.findByItemTrabalhoIdAndDocumento(itemTrabalhoId, documento)
                .stream().map(this::toDTO).collect(Collectors.toList());
    }

    public Optional<AnexoDocumento> getById(Long id) {
        return anexoDocumentoRepository.findById(id);
    }

    public void delete(Long id) {
        Optional<AnexoDocumento> anexoOpt = anexoDocumentoRepository.findById(id);
        if (anexoOpt.isPresent()) {
            AnexoDocumento anexo = anexoOpt.get();
            try {
                Files.deleteIfExists(Paths.get(anexo.getFilePath()));
            } catch (IOException e) {
                e.printStackTrace(); // Apenas loga, mas continua para remover do banco
            }
            apagarPaginasPdf(id);
            anexoDocumentoRepository.deleteById(id);
        }
    }

    public boolean ehPdf(AnexoDocumento anexo) {
        String tipo = anexo.getFileType() == null ? "" : anexo.getFileType().toLowerCase();
        String nome = anexo.getFileName() == null ? "" : anexo.getFileName().toLowerCase();
        return tipo.equals("application/pdf") || nome.endsWith(".pdf");
    }

    /** Número de páginas do PDF anexado. */
    public int contarPaginasPdf(AnexoDocumento anexo) throws IOException {
        try (PDDocument doc = Loader.loadPDF(new File(anexo.getFilePath()))) {
            return doc.getNumberOfPages();
        }
    }

    /**
     * Orientação de cada página do PDF anexado (true = paisagem), como aparece na imagem gerada:
     * CropBox com largura e altura trocadas quando a página tem rotação de 90 ou 270 graus.
     */
    public List<Boolean> paginasEmPaisagem(AnexoDocumento anexo) throws IOException {
        List<Boolean> paisagem = new ArrayList<>();
        try (PDDocument doc = Loader.loadPDF(new File(anexo.getFilePath()))) {
            for (PDPage pagina : doc.getPages()) {
                PDRectangle caixa = pagina.getCropBox();
                float largura = caixa.getWidth();
                float altura = caixa.getHeight();
                int rotacao = Math.floorMod(pagina.getRotation(), 360);
                if (rotacao == 90 || rotacao == 270) {
                    float troca = largura;
                    largura = altura;
                    altura = troca;
                }
                paisagem.add(largura > altura);
            }
        }
        return paisagem;
    }

    /** Página (começando em 1) do PDF anexado, em JPEG. Gera na 1ª vez e reaproveita depois. */
    public byte[] paginaPdfComoImagem(AnexoDocumento anexo, int pagina) throws IOException {
        Path destino = Paths.get(PAGINAS_PDF_DIR, String.valueOf(anexo.getId()), pagina + ".jpg");
        if (Files.exists(destino)) {
            return Files.readAllBytes(destino);
        }
        try (PDDocument doc = Loader.loadPDF(new File(anexo.getFilePath()))) {
            if (pagina < 1 || pagina > doc.getNumberOfPages()) {
                throw new IllegalArgumentException("Página inexistente: " + pagina);
            }
            BufferedImage imagem = new PDFRenderer(doc).renderImageWithDPI(pagina - 1, PAGINAS_PDF_DPI, ImageType.RGB);
            Files.createDirectories(destino.getParent());
            Path temporario = destino.resolveSibling(pagina + ".jpg.tmp");
            ImageIO.write(imagem, "jpg", temporario.toFile());
            Files.move(temporario, destino, StandardCopyOption.REPLACE_EXISTING);
            return Files.readAllBytes(destino);
        }
    }

    private void apagarPaginasPdf(Long id) {
        File pasta = Paths.get(PAGINAS_PDF_DIR, String.valueOf(id)).toFile();
        File[] arquivos = pasta.listFiles();
        if (arquivos != null) {
            for (File f : arquivos) f.delete();
        }
        pasta.delete();
    }

    private AnexoDocumentoDTO toDTO(AnexoDocumento anexo) {
        AnexoDocumentoDTO dto = new AnexoDocumentoDTO();
        dto.setId(anexo.getId());
        dto.setFileName(anexo.getFileName());
        dto.setFileType(anexo.getFileType());
        dto.setDataHora(anexo.getDataHora());
        dto.setResponsavel(anexo.getResponsavel());
        dto.setItemTrabalhoId(anexo.getItemTrabalhoId());
        dto.setDocumento(anexo.getDocumento());
        dto.setSecao(anexo.getSecao());
        return dto;
    }
}
