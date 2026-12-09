package sisaudin.service.cadastroBasico;

import java.time.LocalDate;
import sisaudin.service.cadastroBasico.DocumentoNumeroService;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import sisaudin.model.cadastroBasico.*;
import sisaudin.repository.cadastroBasico.GerenciaRepository;
import sisaudin.repository.cadastroBasico.ItemTrabalhoRepository;
import sisaudin.repository.cadastroBasico.RelatorioFinalRepository;
import sisaudin.repository.cadastroBasico.RelatorioPreliminarRepository;
import jakarta.persistence.EntityNotFoundException;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class RelatorioFinalService {

    @Autowired
    private DocumentoNumeroService numeroService;


    @Autowired
    private RelatorioFinalRepository repository;

    @Autowired
    private RelatorioPreliminarRepository preliminarRepository;

    @Autowired
    private ItemTrabalhoRepository itemTrabalhoRepository;

    @Autowired
    private GerenciaRepository gerenciaRepository;

    @Autowired
    private PlatformTransactionManager transactionManager;

    @Autowired
    private sisaudin.repository.cadastroBasico.PlanejamentoRepository planejamentoRepository;

    public RelatorioFinal getOrCreateByItemTrabalhoId(Long itemTrabalhoId) {
        return getOrCreateByItemTrabalhoId(itemTrabalhoId, null);
    }

    /**
     * @param especial tipo pedido na criação (true = REAI). Não decide o tipo: havendo preliminar,
     *                 o final herda tipo e número dele; senão, o tipo vem do item (PAINT = RAI, EXTRA = REAI).
     */
    public RelatorioFinal getOrCreateByItemTrabalhoId(Long itemTrabalhoId, Boolean especial) {
        Optional<RelatorioFinal> existing = repository.findByItemTrabalho_Id(itemTrabalhoId);
        if (existing.isPresent()) {
            return existing.get();
        }
        return createFromRelatorioPreliminar(itemTrabalhoId, especial);
    }

    public RelatorioFinal createFromRelatorioPreliminar(Long itemTrabalhoId, Boolean especial) {
        // A transação fica dentro da reserva, para o número já estar gravado quando ela for liberada
        return numeroService.executarComNumeroReservado(() ->
                new TransactionTemplate(transactionManager).execute(status -> criarParaItemTrabalho(itemTrabalhoId, especial)));
    }

    private RelatorioFinal criarParaItemTrabalho(Long itemTrabalhoId, Boolean especial) {
        ItemTrabalho itemTrabalho = itemTrabalhoRepository.findById(itemTrabalhoId)
                .orElseThrow(() -> new RuntimeException("ItemTrabalho não encontrado: " + itemTrabalhoId));

        RelatorioFinal novoRelatorio = RelatorioFinal.builder()
                .itemTrabalho(itemTrabalho)
                .build();

        // Clonar dados do relatório preliminar
        Optional<RelatorioPreliminar> preliminarOpt = preliminarRepository.findByItemTrabalho_Id(itemTrabalhoId);
        if (preliminarOpt.isEmpty() || preliminarOpt.get().getNumero() == null) {
            // Sem preliminar numerado: recebe o próximo número da sequência do tipo.
            // Sem preliminar, o tipo vem do item: PAINT gera RAI, EXTRA gera REAI (o parâmetro "especial" não decide).
            boolean ehEspecial = preliminarOpt.map(p -> Boolean.TRUE.equals(p.getEspecial()))
                    .orElseGet(() -> DocumentoNumeroService.exigirTipoRelatorioDoItem(itemTrabalho));
            Integer anoAtual = LocalDate.now().getYear();
            novoRelatorio.setEspecial(ehEspecial);
            novoRelatorio.setAno(anoAtual);
            novoRelatorio.setNumero(numeroService.getNextAvailableNumber("RelatorioFinal", anoAtual, itemTrabalhoId, ehEspecial));
        }
        if (preliminarOpt.isEmpty()) {
            // Sem preliminar para copiar: textos padrão do modelo, como na criação do preliminar
            List<Planejamento> planejamentos = planejamentoRepository.findByItemTrabalhoId(itemTrabalhoId);
            Planejamento plan = planejamentos != null && !planejamentos.isEmpty() ? planejamentos.get(0) : null;
            aplicarTextosPadrao(novoRelatorio,
                    TextosPadraoRelatorio.gerar(itemTrabalho, Boolean.TRUE.equals(novoRelatorio.getEspecial()), plan));
        }
        if (preliminarOpt.isPresent()) {
            RelatorioPreliminar preliminar = preliminarOpt.get();
            novoRelatorio.setEspecial(Boolean.TRUE.equals(preliminar.getEspecial()));
            novoRelatorio.setIntroducao(preliminar.getIntroducao());
            novoRelatorio.setConsideracoes(preliminar.getConsideracoes());
            novoRelatorio.setDataInicial(preliminar.getDataInicial());
            novoRelatorio.setDataFinal(preliminar.getDataFinal());
            if (preliminar.getNumero() != null) {
                novoRelatorio.setAno(preliminar.getAno());
                novoRelatorio.setNumero(preliminar.getNumero());
            }

            novoRelatorio.setPlanObjetivo(preliminar.getPlanObjetivo());
            novoRelatorio.setPlanRiscos(preliminar.getPlanRiscos());
            novoRelatorio.setPlanEscopo(preliminar.getPlanEscopo());
            novoRelatorio.setPlanLimitacoes(preliminar.getPlanLimitacoes());
            novoRelatorio.setPlanCriterios(preliminar.getPlanCriterios());
            novoRelatorio.setPlanProcedimentos(preliminar.getPlanProcedimentos());
            novoRelatorio.setPlanAmostra(preliminar.getPlanAmostra());
            
            novoRelatorio.setPlanTextoInicial(preliminar.getPlanTextoInicial());
            novoRelatorio.setPreliminaresTextoInicial(preliminar.getPreliminaresTextoInicial());
            novoRelatorio.setConstatacoesTextoInicial(preliminar.getConstatacoesTextoInicial());

            if (preliminar.getGerenciasDestinatarias() != null) {
                novoRelatorio.getGerenciasDestinatarias().addAll(preliminar.getGerenciasDestinatarias());
            }

            // As listas do preliminar já vêm na ordem gravada; a cópia guarda essa posição.
            if (preliminar.getPreliminares() != null) {
                for (RelatorioPreliminarInformacao ip : preliminar.getPreliminares()) {
                    RelatorioFinalInformacao inf = RelatorioFinalInformacao.builder()
                            .titulo(ip.getTitulo())
                            .content(ip.getContent())
                            .ordem(novoRelatorio.getPreliminares().size())
                            .relatorioFinal(novoRelatorio)
                            .build();
                    novoRelatorio.getPreliminares().add(inf);
                }
            }
            
            if (preliminar.getConstatacoes() != null) {
                for (RelatorioPreliminarConstatacao c : preliminar.getConstatacoes()) {
                    RelatorioFinalConstatacao cf = RelatorioFinalConstatacao.builder()
                            .titulo(c.getTitulo())
                            .content(c.getContent())
                            .resumoFato(c.getResumoFato())
                            .resumoCriterio(c.getResumoCriterio())
                            .resumoCausa(c.getResumoCausa())
                            .resumoImpacto(c.getResumoImpacto())
                            .ordem(novoRelatorio.getConstatacoes().size())
                            .relatorioFinal(novoRelatorio)
                            .build();
                    
                    if (c.getRecomendacoes() != null) {
                        for (RelatorioPreliminarRecomendacao r : c.getRecomendacoes()) {
                            RelatorioFinalRecomendacao rf = RelatorioFinalRecomendacao.builder()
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
                    novoRelatorio.getConstatacoes().add(cf);
                }
            }

            if (preliminar.getAnexosFinais() != null) {
                for (AnexoRelatorio ar : preliminar.getAnexosFinais()) {
                    AnexoRelatorioFinal arf = AnexoRelatorioFinal.builder()
                            .titulo(ar.getTitulo())
                            .tipo(ar.getTipo())
                            .orientacao(ar.getOrientacao())
                            .content(ar.getContent())
                            .ordem(ar.getOrdem())
                            .relatorioFinal(novoRelatorio)
                            .build();
                    novoRelatorio.getAnexosFinais().add(arf);
                }
            }
        }

        return repository.save(novoRelatorio);
    }

    public RelatorioFinal saveOrUpdate(RelatorioFinal dto, Long itemTrabalhoId) {
        RelatorioFinal relatorio = getOrCreateByItemTrabalhoId(itemTrabalhoId, dto.getEspecial());
        
        if (dto.getIntroducao() != null) relatorio.setIntroducao(dto.getIntroducao());
        if (dto.getConsideracoes() != null) relatorio.setConsideracoes(dto.getConsideracoes());
        if (dto.getDataInicial() != null) relatorio.setDataInicial(dto.getDataInicial());
        if (dto.getDataFinal() != null) relatorio.setDataFinal(dto.getDataFinal());
        if (dto.getAno() != null) relatorio.setAno(dto.getAno());
        if (dto.getNumero() != null) relatorio.setNumero(dto.getNumero());

        if (dto.getPlanObjetivo() != null) relatorio.setPlanObjetivo(dto.getPlanObjetivo());
        if (dto.getPlanRiscos() != null) relatorio.setPlanRiscos(dto.getPlanRiscos());
        if (dto.getPlanEscopo() != null) relatorio.setPlanEscopo(dto.getPlanEscopo());
        if (dto.getPlanLimitacoes() != null) relatorio.setPlanLimitacoes(dto.getPlanLimitacoes());
        if (dto.getPlanCriterios() != null) relatorio.setPlanCriterios(dto.getPlanCriterios());
        if (dto.getPlanProcedimentos() != null) relatorio.setPlanProcedimentos(dto.getPlanProcedimentos());
        if (dto.getPlanAmostra() != null) relatorio.setPlanAmostra(dto.getPlanAmostra());
        if (dto.getPlanTextoInicial() != null) relatorio.setPlanTextoInicial(dto.getPlanTextoInicial());
        if (dto.getPreliminaresTextoInicial() != null) relatorio.setPreliminaresTextoInicial(dto.getPreliminaresTextoInicial());
        if (dto.getConstatacoesTextoInicial() != null) relatorio.setConstatacoesTextoInicial(dto.getConstatacoesTextoInicial());

        updateCollections(relatorio, dto);
        
        return repository.save(relatorio);
    }

    public RelatorioFinal saveOrUpdate(RelatorioFinal dto) {
        RelatorioFinal relatorio;
        if (dto.getId() != null) {
            relatorio = findById(dto.getId());
        } else {
            relatorio = new RelatorioFinal();
        }

        relatorio.setDataInicial(dto.getDataInicial());
        relatorio.setDataFinal(dto.getDataFinal());
        relatorio.setAno(dto.getAno());
        relatorio.setNumero(dto.getNumero());
        
        relatorio.setIntroducao(dto.getIntroducao());
        relatorio.setConsideracoes(dto.getConsideracoes());
        relatorio.setPlanObjetivo(dto.getPlanObjetivo());
        relatorio.setPlanRiscos(dto.getPlanRiscos());
        relatorio.setPlanEscopo(dto.getPlanEscopo());
        relatorio.setPlanLimitacoes(dto.getPlanLimitacoes());
        relatorio.setPlanCriterios(dto.getPlanCriterios());
        relatorio.setPlanProcedimentos(dto.getPlanProcedimentos());
        relatorio.setPlanAmostra(dto.getPlanAmostra());
        
        relatorio.setPlanTextoInicial(dto.getPlanTextoInicial());
        relatorio.setPreliminaresTextoInicial(dto.getPreliminaresTextoInicial());
        relatorio.setConstatacoesTextoInicial(dto.getConstatacoesTextoInicial());

        if (dto.getItemTrabalho() != null && dto.getItemTrabalho().getId() != null) {
            ItemTrabalho item = itemTrabalhoRepository.findById(dto.getItemTrabalho().getId())
                    .orElseThrow(() -> new EntityNotFoundException("Item de trabalho não encontrado"));
            relatorio.setItemTrabalho(item);
        }

        updateCollections(relatorio, dto);

        return repository.save(relatorio);
    }

    public List<RelatorioFinal> findAll() {
        return repository.findAll();
    }

    public void delete(Long id) {
        repository.deleteById(id);
    }

    public RelatorioFinal createEmpty(Boolean especial) {
        boolean ehEspecial = Boolean.TRUE.equals(especial);
        return numeroService.executarComNumeroReservado(() -> {
            RelatorioFinal relatorio = RelatorioFinal.builder().especial(ehEspecial).build();
            // Sem item: os textos padrão saem com os marcadores em aberto
            aplicarTextosPadrao(relatorio, TextosPadraoRelatorio.gerar(null, ehEspecial, null));

            Integer anoAtual = LocalDate.now().getYear();
            relatorio.setAno(anoAtual);
            relatorio.setNumero(numeroService.getNextAvailableNumber("RelatorioFinal", anoAtual, null, ehEspecial));
            return repository.save(relatorio);
        });
    }

    private static void aplicarTextosPadrao(RelatorioFinal r, TextosPadraoRelatorio.Textos t) {
        r.setIntroducao(t.introducao());
        r.setPlanTextoInicial(t.planTextoInicial());
        r.setPlanObjetivo(t.planObjetivo());
        r.setPlanRiscos(t.planRiscos());
        r.setPlanEscopo(t.planEscopo());
        r.setPlanLimitacoes(t.planLimitacoes());
        r.setPlanCriterios(t.planCriterios());
        r.setPlanProcedimentos(t.planProcedimentos());
        r.setPlanAmostra(t.planAmostra());
        r.setPreliminaresTextoInicial(t.preliminaresTextoInicial());
        r.setConstatacoesTextoInicial(t.constatacoesTextoInicial());
        r.setConsideracoes(t.consideracoes());
    }

    public RelatorioFinal findById(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new RuntimeException("RelatorioFinal não encontrado: " + id));
    }

    public RelatorioFinal updateById(Long id, RelatorioFinal dto, Long itemTrabalhoId) {
        RelatorioFinal relatorio = findById(id);

        if (itemTrabalhoId != null) {
            ItemTrabalho itemTrabalho = itemTrabalhoRepository.findById(itemTrabalhoId)
                    .orElseThrow(() -> new RuntimeException("ItemTrabalho não encontrado: " + itemTrabalhoId));
            // Só valida quando o vínculo muda, para não travar a edição de relatórios antigos
            if (relatorio.getItemTrabalho() == null || !itemTrabalhoId.equals(relatorio.getItemTrabalho().getId())) {
                DocumentoNumeroService.validarVinculoRelatorio(itemTrabalho, relatorio.getEspecial());
            }
            relatorio.setItemTrabalho(itemTrabalho);
        }

        if (dto.getIntroducao() != null) relatorio.setIntroducao(dto.getIntroducao());
        if (dto.getConsideracoes() != null) relatorio.setConsideracoes(dto.getConsideracoes());
        
        if (dto.getDataInicial() != null) relatorio.setDataInicial(dto.getDataInicial());
        if (dto.getDataFinal() != null) relatorio.setDataFinal(dto.getDataFinal());
        if (dto.getAno() != null) relatorio.setAno(dto.getAno());
        if (dto.getNumero() != null) relatorio.setNumero(dto.getNumero());

        if (dto.getPlanObjetivo() != null) relatorio.setPlanObjetivo(dto.getPlanObjetivo());
        if (dto.getPlanRiscos() != null) relatorio.setPlanRiscos(dto.getPlanRiscos());
        if (dto.getPlanEscopo() != null) relatorio.setPlanEscopo(dto.getPlanEscopo());
        if (dto.getPlanLimitacoes() != null) relatorio.setPlanLimitacoes(dto.getPlanLimitacoes());
        if (dto.getPlanCriterios() != null) relatorio.setPlanCriterios(dto.getPlanCriterios());
        if (dto.getPlanProcedimentos() != null) relatorio.setPlanProcedimentos(dto.getPlanProcedimentos());
        if (dto.getPlanAmostra() != null) relatorio.setPlanAmostra(dto.getPlanAmostra());
        if (dto.getPlanTextoInicial() != null) relatorio.setPlanTextoInicial(dto.getPlanTextoInicial());
        if (dto.getPreliminaresTextoInicial() != null) relatorio.setPreliminaresTextoInicial(dto.getPreliminaresTextoInicial());
        if (dto.getConstatacoesTextoInicial() != null) relatorio.setConstatacoesTextoInicial(dto.getConstatacoesTextoInicial());

        updateCollections(relatorio, dto);

        return repository.save(relatorio);
    }

    // Mescla pelo id só dentro deste documento; a ordem é a posição na lista (ver MesclaItensDocumento).
    private void updateCollections(RelatorioFinal relatorio, RelatorioFinal dto) {
        MesclaItensDocumento.mesclar(relatorio.getPreliminares(), dto.getPreliminares(),
                RelatorioFinalInformacao::getId, i -> i.setId(null), null,
                (destino, origem) -> {
                    destino.setTitulo(origem.getTitulo());
                    destino.setContent(origem.getContent());
                },
                i -> i.setRelatorioFinal(relatorio),
                RelatorioFinalInformacao::setOrdem);

        if (dto.getConstatacoes() != null) {
            Map<Long, RelatorioFinalRecomendacao> recomendacoesDoDocumento = new HashMap<>();
            for (RelatorioFinalConstatacao c : relatorio.getConstatacoes()) {
                for (RelatorioFinalRecomendacao r : c.getRecomendacoes()) {
                    if (r.getId() != null) recomendacoesDoDocumento.put(r.getId(), r);
                }
            }
            MesclaItensDocumento.mesclar(relatorio.getConstatacoes(), dto.getConstatacoes(),
                    RelatorioFinalConstatacao::getId, c -> c.setId(null), null,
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
                        c.setRelatorioFinal(relatorio);
                        mesclarRecomendacoes(c, c.getRecomendacoes(), recomendacoesDoDocumento);
                    },
                    RelatorioFinalConstatacao::setOrdem);
        }

        MesclaItensDocumento.mesclar(relatorio.getAnexosFinais(), dto.getAnexosFinais(),
                AnexoRelatorioFinal::getId, a -> a.setId(null), null,
                (destino, origem) -> {
                    destino.setTitulo(origem.getTitulo());
                    destino.setTipo(origem.getTipo());
                    destino.setOrientacao(origem.getOrientacao());
                    destino.setContent(origem.getContent());
                },
                a -> a.setRelatorioFinal(relatorio),
                (a, posicao) -> a.setOrdem(posicao + 1));

        updateGerenciasDestinatarias(relatorio, dto);
    }

    private void updateGerenciasDestinatarias(RelatorioFinal relatorio, RelatorioFinal dto) {
        if (dto.getGerenciasDestinatarias() != null) {
            List<Gerencia> gerencias = dto.getGerenciasDestinatarias().stream()
                    .filter(g -> g.getId() != null)
                    .map(g -> gerenciaRepository.findById(g.getId()).orElse(null))
                    .filter(java.util.Objects::nonNull)
                    .collect(java.util.stream.Collectors.toList());
            relatorio.setGerenciasDestinatarias(gerencias);
        }
    }

    /**
     * Recomendação com id de outra constatação do mesmo documento é movida (mantém o id e os reportes);
     * id de fora do documento vira recomendação nova.
     */
    private void mesclarRecomendacoes(RelatorioFinalConstatacao constatacao,
                                      List<RelatorioFinalRecomendacao> recebidas,
                                      Map<Long, RelatorioFinalRecomendacao> recomendacoesDoDocumento) {
        MesclaItensDocumento.mesclar(constatacao.getRecomendacoes(), recebidas,
                RelatorioFinalRecomendacao::getId, r -> r.setId(null), recomendacoesDoDocumento::get,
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
                RelatorioFinalRecomendacao::setOrdem);
    }

    private void mesclarReportes(RelatorioFinalRecomendacao recomendacao, List<RelatorioFinalRecomendacaoReporte> recebidos) {
        MesclaItensDocumento.mesclar(recomendacao.getReportes(), recebidos,
                RelatorioFinalRecomendacaoReporte::getId, rep -> rep.setId(null), null,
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
