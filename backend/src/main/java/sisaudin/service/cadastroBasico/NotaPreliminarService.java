package sisaudin.service.cadastroBasico;

import java.time.LocalDate;
import sisaudin.service.cadastroBasico.DocumentoNumeroService;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import sisaudin.model.cadastroBasico.AnexoRelatorio;
import sisaudin.model.cadastroBasico.Gerencia;
import sisaudin.model.cadastroBasico.ItemTrabalho;
import sisaudin.model.cadastroBasico.NotaPreliminar;
import sisaudin.model.cadastroBasico.NotaPreliminarConstatacao;
import sisaudin.model.cadastroBasico.NotaPreliminarInformacao;
import sisaudin.model.cadastroBasico.NotaPreliminarRecomendacao;
import sisaudin.repository.cadastroBasico.GerenciaRepository;
import sisaudin.repository.cadastroBasico.ItemTrabalhoRepository;
import sisaudin.repository.cadastroBasico.NotaPreliminarRepository;
import jakarta.persistence.EntityNotFoundException;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class NotaPreliminarService {

    @Autowired
    private DocumentoNumeroService numeroService;


    @Autowired
    private NotaPreliminarRepository repository;

    @Autowired
    private ItemTrabalhoRepository itemTrabalhoRepository;

    @Autowired
    private GerenciaRepository gerenciaRepository;

    public NotaPreliminar getOrCreateByItemTrabalhoId(Long itemTrabalhoId) {
        Optional<NotaPreliminar> existing = repository.findByItemTrabalho_Id(itemTrabalhoId);
        if (existing.isPresent()) {
            return existing.get();
        }

        ItemTrabalho itemTrabalho = itemTrabalhoRepository.findById(itemTrabalhoId)
                .orElseThrow(() -> new RuntimeException("ItemTrabalho não encontrado: " + itemTrabalhoId));

        NotaPreliminar novaNota = NotaPreliminar.builder()
                .itemTrabalho(itemTrabalho)
                .build();

        Integer anoAtual = LocalDate.now().getYear();
        novaNota.setAno(anoAtual);
        novaNota.setNumero(numeroService.getNextAvailableNumber("NotaPreliminar", anoAtual, itemTrabalhoId));
        return repository.save(novaNota);
    }

    public NotaPreliminar saveOrUpdate(NotaPreliminar dto, Long itemTrabalhoId) {
        NotaPreliminar nota = getOrCreateByItemTrabalhoId(itemTrabalhoId);
        
        if (dto.getIntroducao() != null) nota.setIntroducao(dto.getIntroducao());
        if (dto.getConsideracoes() != null) nota.setConsideracoes(dto.getConsideracoes());
        if (dto.getPreliminaresTextoInicial() != null) nota.setPreliminaresTextoInicial(dto.getPreliminaresTextoInicial());
        if (dto.getConstatacoesTextoInicial() != null) nota.setConstatacoesTextoInicial(dto.getConstatacoesTextoInicial());
        if (dto.getDataInicial() != null) nota.setDataInicial(dto.getDataInicial());
        if (dto.getDataFinal() != null) nota.setDataFinal(dto.getDataFinal());
        if (dto.getAno() != null) nota.setAno(dto.getAno());
        if (dto.getNumero() != null) nota.setNumero(dto.getNumero());


        updateCollections(nota, dto);
        
        return repository.save(nota);
    }

    public NotaPreliminar saveOrUpdate(NotaPreliminar dto) {
        NotaPreliminar nota;
        if (dto.getId() != null) {
            nota = findById(dto.getId());
        } else {
            nota = new NotaPreliminar();
        }

        nota.setDataInicial(dto.getDataInicial());
        nota.setDataFinal(dto.getDataFinal());
        nota.setAno(dto.getAno());
        nota.setNumero(dto.getNumero());
        
        nota.setIntroducao(dto.getIntroducao());
        nota.setConsideracoes(dto.getConsideracoes());
        nota.setPreliminaresTextoInicial(dto.getPreliminaresTextoInicial());
        nota.setConstatacoesTextoInicial(dto.getConstatacoesTextoInicial());
        

        if (dto.getItemTrabalho() != null && dto.getItemTrabalho().getId() != null) {
            ItemTrabalho item = itemTrabalhoRepository.findById(dto.getItemTrabalho().getId())
                    .orElseThrow(() -> new EntityNotFoundException("Item de trabalho não encontrado"));
            nota.setItemTrabalho(item);
        }

        updateCollections(nota, dto);

        return repository.save(nota);
    }

    public List<NotaPreliminar> findAll() {
        return repository.findAll();
    }

    public void delete(Long id) {
        repository.deleteById(id);
    }

    public NotaPreliminar createEmpty() {
        NotaPreliminar nota = NotaPreliminar.builder().build();
        
        Integer anoAtual = LocalDate.now().getYear();
        nota.setAno(anoAtual);
        nota.setNumero(numeroService.getNextAvailableNumber("NotaPreliminar", anoAtual, null));
        return repository.save(nota);
    }

    public NotaPreliminar findById(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new RuntimeException("NotaPreliminar não encontrado: " + id));
    }

    public NotaPreliminar updateById(Long id, NotaPreliminar dto, Long itemTrabalhoId) {
        NotaPreliminar nota = findById(id);

        if (itemTrabalhoId != null) {
            ItemTrabalho itemTrabalho = itemTrabalhoRepository.findById(itemTrabalhoId)
                    .orElseThrow(() -> new RuntimeException("ItemTrabalho não encontrado: " + itemTrabalhoId));
            nota.setItemTrabalho(itemTrabalho);
        }

        if (dto.getIntroducao() != null) nota.setIntroducao(dto.getIntroducao());
        if (dto.getConsideracoes() != null) nota.setConsideracoes(dto.getConsideracoes());
        if (dto.getPreliminaresTextoInicial() != null) nota.setPreliminaresTextoInicial(dto.getPreliminaresTextoInicial());
        if (dto.getConstatacoesTextoInicial() != null) nota.setConstatacoesTextoInicial(dto.getConstatacoesTextoInicial());
        
        if (dto.getDataInicial() != null) nota.setDataInicial(dto.getDataInicial());
        if (dto.getDataFinal() != null) nota.setDataFinal(dto.getDataFinal());
        if (dto.getAno() != null) nota.setAno(dto.getAno());
        if (dto.getNumero() != null) nota.setNumero(dto.getNumero());


        updateCollections(nota, dto);

        return repository.save(nota);
    }

    // Mescla pelo id só dentro deste documento; a ordem é a posição na lista (ver MesclaItensDocumento).
    private void updateCollections(NotaPreliminar nota, NotaPreliminar dto) {
        MesclaItensDocumento.mesclar(nota.getPreliminares(), dto.getPreliminares(),
                NotaPreliminarInformacao::getId, i -> i.setId(null), null,
                (destino, origem) -> {
                    destino.setTitulo(origem.getTitulo());
                    destino.setContent(origem.getContent());
                },
                i -> i.setNotaPreliminar(nota),
                NotaPreliminarInformacao::setOrdem);

        if (dto.getConstatacoes() != null) {
            Map<Long, NotaPreliminarRecomendacao> recomendacoesDoDocumento = new HashMap<>();
            for (NotaPreliminarConstatacao c : nota.getConstatacoes()) {
                for (NotaPreliminarRecomendacao r : c.getRecomendacoes()) {
                    if (r.getId() != null) recomendacoesDoDocumento.put(r.getId(), r);
                }
            }
            MesclaItensDocumento.mesclar(nota.getConstatacoes(), dto.getConstatacoes(),
                    NotaPreliminarConstatacao::getId, c -> c.setId(null), null,
                    (destino, origem) -> {
                        destino.setTitulo(origem.getTitulo());
                        destino.setContent(origem.getContent());
                        destino.setResumoFato(origem.getResumoFato());
                        destino.setResumoCriterio(origem.getResumoCriterio());
                        destino.setResumoCausa(origem.getResumoCausa());
                        destino.setResumoImpacto(origem.getResumoImpacto());
                        mesclarRecomendacoes(destino, origem.getRecomendacoes(), recomendacoesDoDocumento);
                    },
                    c -> {
                        c.setNotaPreliminar(nota);
                        mesclarRecomendacoes(c, c.getRecomendacoes(), recomendacoesDoDocumento);
                    },
                    NotaPreliminarConstatacao::setOrdem);
        }

        MesclaItensDocumento.mesclar(nota.getAnexosFinais(), dto.getAnexosFinais(),
                AnexoRelatorio::getId, a -> a.setId(null), null,
                (destino, origem) -> {
                    destino.setTitulo(origem.getTitulo());
                    destino.setTipo(origem.getTipo());
                    destino.setOrientacao(origem.getOrientacao());
                    destino.setContent(origem.getContent());
                },
                a -> a.setNotaPreliminar(nota),
                (a, posicao) -> a.setOrdem(posicao + 1));

        updateGerenciasDestinatarias(nota, dto);
    }

    private void updateGerenciasDestinatarias(NotaPreliminar nota, NotaPreliminar dto) {
        if (dto.getGerenciasDestinatarias() != null) {
            List<Gerencia> gerencias = dto.getGerenciasDestinatarias().stream()
                    .filter(g -> g.getId() != null)
                    .map(g -> gerenciaRepository.findById(g.getId()).orElse(null))
                    .filter(java.util.Objects::nonNull)
                    .collect(java.util.stream.Collectors.toList());
            nota.setGerenciasDestinatarias(gerencias);
        }
    }

    /**
     * Recomendação com id de outra constatação do mesmo documento é movida (mantém o id);
     * id de fora do documento vira recomendação nova.
     */
    private void mesclarRecomendacoes(NotaPreliminarConstatacao constatacao,
                                      List<NotaPreliminarRecomendacao> recebidas,
                                      Map<Long, NotaPreliminarRecomendacao> recomendacoesDoDocumento) {
        MesclaItensDocumento.mesclar(constatacao.getRecomendacoes(), recebidas,
                NotaPreliminarRecomendacao::getId, r -> r.setId(null), recomendacoesDoDocumento::get,
                (destino, origem) -> {
                    destino.setContent(origem.getContent());
                    destino.setDataLimite(origem.getDataLimite());
                    destino.setNivelRisco(origem.getNivelRisco());
                    destino.setGerencia(origem.getGerencia());
                    destino.setTipoBeneficio(origem.getTipoBeneficio());
                    destino.setDetalheBeneficio(origem.getDetalheBeneficio());
                    destino.setStatusBeneficio(origem.getStatusBeneficio());
                    destino.setAnoImplementacao(origem.getAnoImplementacao());
                    destino.setDescricaoBeneficioRealizado(origem.getDescricaoBeneficioRealizado());
                    destino.setDescricaoCustoBeneficio(origem.getDescricaoCustoBeneficio());
                    destino.setValorCustoBeneficio(origem.getValorCustoBeneficio());
                    destino.setValorBrutoBeneficio(origem.getValorBrutoBeneficio());
                    destino.setValorLiquidoBeneficio(origem.getValorLiquidoBeneficio());
                },
                r -> {
                    if (r.getConstatacao() != null) {
                        MesclaItensDocumento.tirarDoPaiAnterior(r.getConstatacao().getRecomendacoes(), r, constatacao.getRecomendacoes());
                    }
                    r.setConstatacao(constatacao);
                },
                NotaPreliminarRecomendacao::setOrdem);
    }
}
