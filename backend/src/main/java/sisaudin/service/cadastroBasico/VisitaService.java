package sisaudin.service.cadastroBasico;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import sisaudin.model.cadastroBasico.Visita;
import sisaudin.repository.cadastroBasico.ItemTrabalhoRepository;
import sisaudin.repository.cadastroBasico.VisitaRepository;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * Registro de Visita Técnica (tela criada em 30/11/2026, no padrão da OS).
 * Um item pode ter várias visitas: o número é sequencial por ano, sem compartilhar com outro documento.
 */
@Service
public class VisitaService {

    @Autowired
    private VisitaRepository visitaRepository;

    @Autowired
    private ItemTrabalhoRepository itemTrabalhoRepository;

    public List<Visita> findAll() {
        return visitaRepository.findAll();
    }

    public List<Visita> findByItemTrabalhoId(Long itemTrabalhoId) {
        return visitaRepository.findByItemTrabalho_IdOrderByIdAsc(itemTrabalhoId);
    }

    public Optional<Visita> findById(Long id) {
        return visitaRepository.findById(id);
    }

    /** Criação: item pelo id, ano atual se vazio, próximo número do ano, data de criação e status Minuta. */
    @Transactional
    public synchronized Visita save(Visita visita) {
        visita.setId(null);
        if (visita.getItemTrabalho() != null && visita.getItemTrabalho().getId() != null) {
            visita.setItemTrabalho(itemTrabalhoRepository.findById(visita.getItemTrabalho().getId()).orElse(null));
        }
        if (visita.getAno() == null) visita.setAno(LocalDate.now().getYear());
        if (visita.getNumero() == null) {
            Integer maior = visitaRepository.maiorNumeroDoAno(visita.getAno());
            visita.setNumero((maior == null ? 0 : maior) + 1);
        }
        if (visita.getDataCriacao() == null) visita.setDataCriacao(LocalDateTime.now());
        if (visita.getStatus() == null || visita.getStatus().trim().isEmpty()) visita.setStatus("Minuta");
        return visitaRepository.save(visita);
    }

    /** Atualização: copia só os campos da tela; número, ano, item, data de criação e status ficam como estão. */
    @Transactional
    public Optional<Visita> atualizar(Long id, Visita dados) {
        return visitaRepository.findById(id).map(existente -> {
            existente.setTitulo(dados.getTitulo());
            existente.setLocal(dados.getLocal());
            existente.setTexto(dados.getTexto());
            existente.setDataInicial(dados.getDataInicial());
            existente.setDataFinal(dados.getDataFinal());
            if (dados.getStatus() != null && !dados.getStatus().trim().isEmpty()) existente.setStatus(dados.getStatus());
            if (existente.getItemTrabalho() == null && dados.getItemTrabalho() != null && dados.getItemTrabalho().getId() != null) {
                existente.setItemTrabalho(itemTrabalhoRepository.findById(dados.getItemTrabalho().getId()).orElse(null));
            }
            return visitaRepository.save(existente);
        });
    }

    @Transactional
    public void deleteById(Long id) {
        visitaRepository.deleteById(id);
    }
}
