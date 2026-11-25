package sisaudin.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import sisaudin.service.ImagemDocumentoService;

import java.util.Map;

/** Envio das imagens coladas ou arrastadas nos campos de texto dos documentos. */
@RestController
@RequestMapping("/api/imagens")
@CrossOrigin(origins = "*", maxAge = 3600)
public class ImagemDocumentoController {

    @Autowired
    private ImagemDocumentoService imagemService;

    @PostMapping
    public ResponseEntity<Map<String, String>> enviar(@RequestParam("file") MultipartFile file) {
        try {
            String url = imagemService.gravar(file.getBytes(), file.getContentType());
            return ResponseEntity.ok(Map.of("url", url));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.internalServerError().body(Map.of("error", "Não foi possível gravar a imagem."));
        }
    }
}
