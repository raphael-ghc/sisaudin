package sisaudin.service.cadastroBasico;

import java.time.LocalDate;
import sisaudin.service.cadastroBasico.DocumentoNumeroService;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import sisaudin.model.cadastroBasico.*;
import sisaudin.repository.cadastroBasico.GerenciaRepository;
import sisaudin.repository.cadastroBasico.ItemTrabalhoRepository;
import sisaudin.repository.cadastroBasico.NotaFinalRepository;
import sisaudin.repository.cadastroBasico.NotaPreliminarRepository;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class NotaFinalService {

    @Autowired
    private DocumentoNumeroService numeroService;


    @Autowired
    private NotaFinalRepository repository;

    @Autowired
    private NotaPreliminarRepository notaPreliminarRepository;

    @Autowired
    private PlatformTransactionManager transactionManager;

    @Autowired
    private ItemTrabalhoRepository itemTrabalhoRepository;

    @Autowired
    private GerenciaRepository gerenciaRepository;

    public NotaFinal getOrCreateByItemTrabalhoId(Long itemTrabalhoId) {
        Optional<NotaFinal> existing = repository.findByItemTrabalho_Id(itemTrabalhoId);
        if (existing.isPresent()) {
            return existing.get();
        }
        return createFromNotaPreliminar(itemTrabalhoId);
    }

    /**
     * Cria a NA-F do item a partir da NA-P do mesmo item (nunca de um RAI-P; correção de 24/11).
     * Com NA-P: copia textos, itens (na ordem gravada), anexos de texto e gerências, e herda número e ano.
     * Sem NA-P (criação com justificativa): nasce vazia, com o próximo número da sequência NA.
     * Se o item já tem NA-F, devolve a existente.
     */
    public NotaFinal createFromNotaPreliminar(Long itemTrabalhoId) {
        return numeroService.executarComNumeroReservado(() ->
                new TransactionTemplate(transactionManager).execute(status -> {
                    Optional<NotaFinal> existente = repository.findByItemTrabalho_Id(itemTrabalhoId);
                    return existente.isPresent() ? existente.get() : criarParaItemTrabalho(itemTrabalhoId);
                }));
    }

    private NotaFinal criarParaItemTrabalho(Long itemTrabalhoId) {
        ItemTrabalho itemTrabalho = itemTrabalhoRepository.findById(itemTrabalhoId)
                .orElseThrow(() -> new RuntimeException("ItemTrabalho não encontrado: " + itemTrabalhoId));

        NotaFinal novaNota = NotaFinal.builder()
                .itemTrabalho(itemTrabalho)
                .build();

        Optional<NotaPreliminar> preliminarOpt = notaPreliminarRepository.findByItemTrabalho_Id(itemTrabalhoId);
        if (preliminarOpt.isEmpty() || preliminarOpt.get().getNumero() == null) {
            Integer anoAtual = LocalDate.now().getYear();
            novaNota.setAno(anoAtual);
            novaNota.setNumero(numeroService.getNextAvailableNumber("NotaFinal", anoAtual, itemTrabalhoId));
        }
        if (preliminarOpt.isPresent()) {
            NotaPreliminar preliminar = preliminarOpt.get();
            novaNota.setIntroducao(preliminar.getIntroducao());
            novaNota.setConsideracoes(preliminar.getConsideracoes());
            novaNota.setPreliminaresTextoInicial(preliminar.getPreliminaresTextoInicial());
            novaNota.setConstatacoesTextoInicial(preliminar.getConstatacoesTextoInicial());
            novaNota.setDataInicial(preliminar.getDataInicial());
            novaNota.setDataFinal(preliminar.getDataFinal());
            if (preliminar.getNumero() != null) {
                novaNota.setAno(preliminar.getAno());
                novaNota.setNumero(preliminar.getNumero());
            }

            if (preliminar.getGerenciasDestinatarias() != null) {
                novaNota.getGerenciasDestinatarias().addAll(preliminar.getGerenciasDestinatarias());
            }

            // As listas da NA-P já vêm na ordem gravada; a cópia guarda essa posição.
            if (preliminar.getPreliminares() != null) {
                for (NotaPreliminarInformacao ip : preliminar.getPreliminares()) {
                    NotaFinalInformacao inf = NotaFinalInformacao.builder()
                            .titulo(ip.getTitulo())
                            .content(ip.getContent())
                            .ordem(novaNota.getPreliminares().size())
                            .notaFinal(novaNota)
                            .build();
                    novaNota.getPreliminares().add(inf);
                }
            }

            if (preliminar.getConstatacoes() != null) {
                for (NotaPreliminarConstatacao c : preliminar.getConstatacoes()) {
                    NotaFinalConstatacao cf = NotaFinalConstatacao.builder()
                            .titulo(c.getTitulo())
                            .content(c.getContent())
                            .resumoFato(c.getResumoFato())
                            .resumoCriterio(c.getResumoCriterio())
                            .resumoCausa(c.getResumoCausa())
                            .resumoImpacto(c.getResumoImpacto())
                            .ordem(novaNota.getConstatacoes().size())
                            .notaFinal(novaNota)
                            .build();

                    if (c.getRecomendacoes() != null) {
                        for (NotaPreliminarRecomendacao r : c.getRecomendacoes()) {
                            NotaFinalRecomendacao rf = NotaFinalRecomendacao.builder()
                                    .content(r.getContent())
                                    .dataLimite(r.getDataLimite())
                                    .nivelRisco(r.getNivelRisco())
                                    .gerencia(r.getGerencia())
                                    .tipoBeneficio(r.getTipoBeneficio())
                                    .detalheBeneficio(r.getDetalheBeneficio())
                                    .statusBeneficio(r.getStatusBeneficio())
                                    .anoImplementacao(r.getAnoImplementacao())
                                    .descricaoBeneficioRealizado(r.getDescricaoBeneficioRealizado())
                                    .descricaoCustoBeneficio(r.getDescricaoCustoBeneficio())
                                    .valorCustoBeneficio(r.getValorCustoBeneficio())
                                    .valorBrutoBeneficio(r.getValorBrutoBeneficio())
                                    .valorLiquidoBeneficio(r.getValorLiquidoBeneficio())
                                    .ordem(cf.getRecomendacoes().size())
                                    .constatacao(cf)
                                    .build();
                            cf.getRecomendacoes().add(rf);
                        }
                    }
                    novaNota.getConstatacoes().add(cf);
                }
            }

            if (preliminar.getAnexosFinais() != null) {
                for (AnexoRelatorio ar : preliminar.getAnexosFinais()) {
                    AnexoNotaFinal arf = AnexoNotaFinal.builder()
                            .titulo(ar.getTitulo())
                            .tipo(ar.getTipo())
                            .orientacao(ar.getOrientacao())
                            .content(ar.getContent())
                            .ordem(ar.getOrdem())
                            .notaFinal(novaNota)
                            .build();
                    novaNota.getAnexosFinais().add(arf);
                }
            }
        }

        return repository.save(novaNota);
    }

    public NotaFinal saveOrUpdate(NotaFinal dto, Long itemTrabalhoId) {
        NotaFinal nota = getOrCreateByItemTrabalhoId(itemTrabalhoId);
        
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

    public NotaFinal saveOrUpdate(NotaFinal dto) {
        NotaFinal nota;
        if (dto.getId() != null) {
            nota = findById(dto.getId());
        } else {
            nota = new NotaFinal();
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

    public List<NotaFinal> findAll() {
        return repository.findAll();
    }

    public void delete(Long id) {
        repository.deleteById(id);
    }

    public NotaFinal createEmpty() {
        NotaFinal nota = NotaFinal.builder().build();
        
        Integer anoAtual = LocalDate.now().getYear();
        nota.setAno(anoAtual);
        nota.setNumero(numeroService.getNextAvailableNumber("NotaFinal", anoAtual, null));
        return repository.save(nota);
    }

    public NotaFinal findById(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new RuntimeException("NotaFinal não encontrado: " + id));
    }

    public NotaFinal updateById(Long id, NotaFinal dto, Long itemTrabalhoId) {
        NotaFinal nota = findById(id);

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
    private void updateCollections(NotaFinal nota, NotaFinal dto) {
        MesclaItensDocumento.mesclar(nota.getPreliminares(), dto.getPreliminares(),
                NotaFinalInformacao::getId, i -> i.setId(null), null,
                (destino, origem) -> {
                    destino.setTitulo(origem.getTitulo());
                    destino.setContent(origem.getContent());
                },
                i -> i.setNotaFinal(nota),
                NotaFinalInformacao::setOrdem);

        if (dto.getConstatacoes() != null) {
            Map<Long, NotaFinalRecomendacao> recomendacoesDoDocumento = new HashMap<>();
            for (NotaFinalConstatacao c : nota.getConstatacoes()) {
                for (NotaFinalRecomendacao r : c.getRecomendacoes()) {
                    if (r.getId() != null) recomendacoesDoDocumento.put(r.getId(), r);
                }
            }
            MesclaItensDocumento.mesclar(nota.getConstatacoes(), dto.getConstatacoes(),
                    NotaFinalConstatacao::getId, c -> c.setId(null), null,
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
                        c.setNotaFinal(nota);
                        mesclarRecomendacoes(c, c.getRecomendacoes(), recomendacoesDoDocumento);
                    },
                    NotaFinalConstatacao::setOrdem);
        }

        MesclaItensDocumento.mesclar(nota.getAnexosFinais(), dto.getAnexosFinais(),
                AnexoNotaFinal::getId, a -> a.setId(null), null,
                (destino, origem) -> {
                    destino.setTitulo(origem.getTitulo());
                    destino.setTipo(origem.getTipo());
                    destino.setOrientacao(origem.getOrientacao());
                    destino.setContent(origem.getContent());
                },
                a -> a.setNotaFinal(nota),
                (a, posicao) -> a.setOrdem(posicao + 1));

        updateGerenciasDestinatarias(nota, dto);
    }

    private void updateGerenciasDestinatarias(NotaFinal nota, NotaFinal dto) {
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
     * Recomendação com id de outra constatação do mesmo documento é movida (mantém o id e os reportes);
     * id de fora do documento vira recomendação nova.
     */
    private void mesclarRecomendacoes(NotaFinalConstatacao constatacao,
                                      List<NotaFinalRecomendacao> recebidas,
                                      Map<Long, NotaFinalRecomendacao> recomendacoesDoDocumento) {
        MesclaItensDocumento.mesclar(constatacao.getRecomendacoes(), recebidas,
                NotaFinalRecomendacao::getId, r -> r.setId(null), recomendacoesDoDocumento::get,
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
                    mesclarReportes(destino, origem.getReportes());
                },
                r -> {
                    if (r.getConstatacao() != null) {
                        MesclaItensDocumento.tirarDoPaiAnterior(r.getConstatacao().getRecomendacoes(), r, constatacao.getRecomendacoes());
                    } else {
                        mesclarReportes(r, r.getReportes()); // recomendação nova: reportes novos também
                    }
                    r.setConstatacao(constatacao);
                },
                NotaFinalRecomendacao::setOrdem);
    }

    private void mesclarReportes(NotaFinalRecomendacao recomendacao, List<NotaFinalRecomendacaoReporte> recebidos) {
        MesclaItensDocumento.mesclar(recomendacao.getReportes(), recebidos,
                NotaFinalRecomendacaoReporte::getId, rep -> rep.setId(null), null,
                (destino, origem) -> {
                    destino.setTipo(origem.getTipo());
                    destino.setDataHora(origem.getDataHora());
                    destino.setGerencia(origem.getGerencia());
                    destino.setResponsavel(origem.getResponsavel());
                    destino.setContent(origem.getContent());
                },
                rep -> rep.setRecomendacao(recomendacao),
                (rep, posicao) -> { }); // reporte não tem ordem: segue a data/hora
    }
}
