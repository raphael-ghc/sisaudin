package sisaudin.service;

import org.springframework.stereotype.Service;

import javax.imageio.ImageIO;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.Map;

/**
 * Imagens dos campos de texto dos documentos (decisão de 19/11/2026): em vez de ficarem em base64
 * dentro do HTML (o que estourava o tamanho dos campos e o salvamento), são gravadas como arquivo em
 * uploads/imagens/ e o texto guarda só o endereço "/uploads/imagens/{hash}.{ext}".
 *
 * O nome do arquivo é o SHA-256 do conteúdo: a mesma imagem gravada duas vezes vira um arquivo só,
 * e o nome não dá para adivinhar.
 */
@Service
public class ImagemDocumentoService {

    public static final String PASTA = "uploads/imagens/";
    public static final String PREFIXO_URL = "/uploads/imagens/";

    private static final Map<String, String> EXTENSOES = Map.of(
            "image/png", "png",
            "image/jpeg", "jpg",
            "image/jpg", "jpg",
            "image/gif", "gif",
            "image/webp", "webp",
            "image/bmp", "bmp"
    );

    /** Extensão para o tipo informado, ou null se o tipo não for uma imagem aceita. */
    public static String extensaoDoTipo(String tipo) {
        if (tipo == null) return null;
        return EXTENSOES.get(tipo.toLowerCase().trim());
    }

    /**
     * Grava a imagem e devolve o endereço relativo.
     * @throws IllegalArgumentException se o tipo não for aceito ou o conteúdo não for uma imagem
     */
    public String gravar(byte[] conteudo, String tipo) throws IOException {
        String ext = extensaoDoTipo(tipo);
        if (ext == null || conteudo == null || conteudo.length == 0) {
            throw new IllegalArgumentException("Tipo de imagem não aceito: " + tipo);
        }
        // Confere que é imagem de verdade (webp não é lido pelo ImageIO padrão: aceita pelo tipo)
        if (!"webp".equals(ext) && ImageIO.read(new ByteArrayInputStream(conteudo)) == null) {
            throw new IllegalArgumentException("O arquivo enviado não é uma imagem válida.");
        }
        String nome = sha256(conteudo) + "." + ext;
        Path pasta = Paths.get(PASTA);
        Files.createDirectories(pasta);
        Path arquivo = pasta.resolve(nome);
        if (!Files.exists(arquivo)) {
            Files.write(arquivo, conteudo);
        }
        return PREFIXO_URL + nome;
    }

    private static String sha256(byte[] dados) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(dados));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
