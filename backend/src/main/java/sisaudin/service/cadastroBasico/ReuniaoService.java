package sisaudin.service.cadastroBasico;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import sisaudin.model.cadastroBasico.Reuniao;
import sisaudin.repository.cadastroBasico.ItemTrabalhoRepository;
import sisaudin.repository.cadastroBasico.ReuniaoRepository;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * Registro de Reunião (tela criada em 30/11/2026, no padrão da OS).
 * Um item pode ter várias reuniões: o número é sequencial por ano, sem compartilhar com outro documento.
 */
@Service
public class ReuniaoService {

    @Autowired
    private ReuniaoRepository reuniaoRepository;

    @Autowired
    private ItemTrabalhoRepository itemTrabalhoRepository;

    public List<Reuniao> findAll() {
        return reuniaoRepository.findAll();
    }

    public List<Reuniao> findByItemTrabalhoId(Long itemTrabalhoId) {
        return reuniaoRepository.findByItemTrabalho_IdOrderByIdAsc(itemTrabalhoId);
    }

    public Optional<Reuniao> findById(Long id) {
        return reuniaoRepository.findById(id);
    }

    /** Criação: item pelo id, ano atual se vazio, próximo número do ano, data de criação e status Minuta. */
    @Transactional
    public synchronized Reuniao save(Reuniao reuniao) {
        reuniao.setId(null);
        if (reuniao.getItemTrabalho() != null && reuniao.getItemTrabalho().getId() != null) {
            reuniao.setItemTrabalho(itemTrabalhoRepository.findById(reuniao.getItemTrabalho().getId()).orElse(null));
        }
        if (reuniao.getAno() == null) reuniao.setAno(LocalDate.now().getYear());
        if (reuniao.getNumero() == null) {
            Integer maior = reuniaoRepository.maiorNumeroDoAno(reuniao.getAno());
            reuniao.setNumero((maior == null ? 0 : maior) + 1);
        }
        if (reuniao.getDataCriacao() == null) reuniao.setDataCriacao(LocalDateTime.now());
        if (reuniao.getStatus() == null || reuniao.getStatus().trim().isEmpty()) reuniao.setStatus("Minuta");
        return reuniaoRepository.save(reuniao);
    }

    /** Atualização: copia só os campos da tela; número, ano, item, data de criação e status ficam como estão. */
    @Transactional
    public Optional<Reuniao> atualizar(Long id, Reuniao dados) {
        return reuniaoRepository.findById(id).map(existente -> {
            existente.setTitulo(dados.getTitulo());
            existente.setTipoReuniao(dados.getTipoReuniao());
            existente.setTexto(dados.getTexto());
            existente.setDataInicial(dados.getDataInicial());
            existente.setDataFinal(dados.getDataFinal());
            if (dados.getStatus() != null && !dados.getStatus().trim().isEmpty()) existente.setStatus(dados.getStatus());
            if (existente.getItemTrabalho() == null && dados.getItemTrabalho() != null && dados.getItemTrabalho().getId() != null) {
                existente.setItemTrabalho(itemTrabalhoRepository.findById(dados.getItemTrabalho().getId()).orElse(null));
            }
            return reuniaoRepository.save(existente);
        });
    }

    @Transactional
    public void deleteById(Long id) {
        reuniaoRepository.deleteById(id);
    }
}
