package sisaudin.service.cadastroBasico;

import java.time.LocalDate;
import sisaudin.service.cadastroBasico.DocumentoNumeroService;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import sisaudin.model.cadastroBasico.AnexoRelatorio;
import sisaudin.model.cadastroBasico.Gerencia;
import sisaudin.model.cadastroBasico.ItemTrabalho;
import sisaudin.model.cadastroBasico.RelatorioPreliminar;
import sisaudin.model.cadastroBasico.RelatorioPreliminarConstatacao;
import sisaudin.model.cadastroBasico.RelatorioPreliminarInformacao;
import sisaudin.model.cadastroBasico.RelatorioPreliminarRecomendacao;
import sisaudin.repository.cadastroBasico.GerenciaRepository;
import sisaudin.repository.cadastroBasico.ItemTrabalhoRepository;
import sisaudin.repository.cadastroBasico.RelatorioPreliminarRepository;
import jakarta.persistence.EntityNotFoundException;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class RelatorioPreliminarService {

    @Autowired
    private DocumentoNumeroService numeroService;


    @Autowired
    private RelatorioPreliminarRepository repository;

    @Autowired
    private ItemTrabalhoRepository itemTrabalhoRepository;

    @Autowired
    private GerenciaRepository gerenciaRepository;

    @Autowired
    private sisaudin.repository.cadastroBasico.RelatorioFinalRepository relatorioFinalRepository;

    @Autowired
    private sisaudin.repository.cadastroBasico.PlanejamentoRepository planejamentoRepository;

    public RelatorioPreliminar getOrCreateByItemTrabalhoId(Long itemTrabalhoId) {
        return getOrCreateByItemTrabalhoId(itemTrabalhoId, null);
    }

    /**
     * @param especial tipo pedido na criação (true = REAI). Não decide o tipo: na criação ele vem
     *                 do item de trabalho (PAINT = RAI, EXTRA = REAI) e não muda depois.
     */
    public RelatorioPreliminar getOrCreateByItemTrabalhoId(Long itemTrabalhoId, Boolean especial) {
        Optional<RelatorioPreliminar> existing = repository.findByItemTrabalho_Id(itemTrabalhoId);
        if (existing.isPresent()) {
            return existing.get();
        }
        return numeroService.executarComNumeroReservado(() -> criarParaItemTrabalho(itemTrabalhoId, especial));
    }

    private RelatorioPreliminar criarParaItemTrabalho(Long itemTrabalhoId, Boolean especial) {

        ItemTrabalho itemTrabalho = itemTrabalhoRepository.findById(itemTrabalhoId)
                .orElseThrow(() -> new RuntimeException("ItemTrabalho não encontrado: " + itemTrabalhoId));

        RelatorioPreliminar novoRelatorio = RelatorioPreliminar.builder()
                .itemTrabalho(itemTrabalho)
                .build();

        // Se o item já tem relatório final, o preliminar segue o mesmo tipo (e herda o número).
        // Senão, o tipo vem do item: PAINT gera RAI, EXTRA gera REAI (o parâmetro "especial" não decide).
        boolean ehEspecial = relatorioFinalRepository.findByItemTrabalho_Id(itemTrabalhoId)
                .map(f -> Boolean.TRUE.equals(f.getEspecial()))
                .orElseGet(() -> DocumentoNumeroService.exigirTipoRelatorioDoItem(itemTrabalho));
        novoRelatorio.setEspecial(ehEspecial);

        // Textos padrão do modelo, com os dados do item e do (primeiro) Planejamento: riscos, escopo e amostra.
        List<sisaudin.model.cadastroBasico.Planejamento> planejamentos = planejamentoRepository.findByItemTrabalhoId(itemTrabalhoId);
        sisaudin.model.cadastroBasico.Planejamento plan = planejamentos != null && !planejamentos.isEmpty() ? planejamentos.get(0) : null;
        aplicarTextosPadrao(novoRelatorio, TextosPadraoRelatorio.gerar(itemTrabalho, ehEspecial, plan));

        Integer anoAtual = LocalDate.now().getYear();
        novoRelatorio.setAno(anoAtual);
        novoRelatorio.setNumero(numeroService.getNextAvailableNumber("RelatorioPreliminar", anoAtual, itemTrabalhoId, ehEspecial));
        return repository.save(novoRelatorio);
    }

    public RelatorioPreliminar saveOrUpdate(RelatorioPreliminar dto, Long itemTrabalhoId) {
        RelatorioPreliminar relatorio = getOrCreateByItemTrabalhoId(itemTrabalhoId, dto.getEspecial());
        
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

    public RelatorioPreliminar saveOrUpdate(RelatorioPreliminar dto) {
        RelatorioPreliminar relatorio;
        if (dto.getId() != null) {
            relatorio = findById(dto.getId());
        } else {
            relatorio = new RelatorioPreliminar();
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

    public List<RelatorioPreliminar> findAll() {
        return repository.findAll();
    }

    public void delete(Long id) {
        repository.deleteById(id);
    }

    public RelatorioPreliminar createEmpty(Boolean especial) {
        boolean ehEspecial = Boolean.TRUE.equals(especial);
        return numeroService.executarComNumeroReservado(() -> {
            RelatorioPreliminar relatorio = RelatorioPreliminar.builder().especial(ehEspecial).build();
            // Sem item: os textos padrão saem com os marcadores em aberto
            aplicarTextosPadrao(relatorio, TextosPadraoRelatorio.gerar(null, ehEspecial, null));

            Integer anoAtual = LocalDate.now().getYear();
            relatorio.setAno(anoAtual);
            relatorio.setNumero(numeroService.getNextAvailableNumber("RelatorioPreliminar", anoAtual, null, ehEspecial));
            return repository.save(relatorio);
        });
    }

    private static void aplicarTextosPadrao(RelatorioPreliminar r, TextosPadraoRelatorio.Textos t) {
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

    public RelatorioPreliminar findById(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new RuntimeException("RelatorioPreliminar não encontrado: " + id));
    }

    public RelatorioPreliminar updateById(Long id, RelatorioPreliminar dto, Long itemTrabalhoId) {
        RelatorioPreliminar relatorio = findById(id);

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
    private void updateCollections(RelatorioPreliminar relatorio, RelatorioPreliminar dto) {
        MesclaItensDocumento.mesclar(relatorio.getPreliminares(), dto.getPreliminares(),
                RelatorioPreliminarInformacao::getId, i -> i.setId(null), null,
                (destino, origem) -> {
                    destino.setTitulo(origem.getTitulo());
                    destino.setContent(origem.getContent());
                },
                i -> i.setRelatorioPreliminar(relatorio),
                RelatorioPreliminarInformacao::setOrdem);

        if (dto.getConstatacoes() != null) {
            // Recomendações do documento, para mover entre constatações mantendo o id
            Map<Long, RelatorioPreliminarRecomendacao> recomendacoesDoDocumento = new HashMap<>();
            for (RelatorioPreliminarConstatacao c : relatorio.getConstatacoes()) {
                for (RelatorioPreliminarRecomendacao r : c.getRecomendacoes()) {
                    if (r.getId() != null) recomendacoesDoDocumento.put(r.getId(), r);
                }
            }
            MesclaItensDocumento.mesclar(relatorio.getConstatacoes(), dto.getConstatacoes(),
                    RelatorioPreliminarConstatacao::getId, c -> c.setId(null), null,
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
                        c.setRelatorioPreliminar(relatorio);
                        mesclarRecomendacoes(c, c.getRecomendacoes(), recomendacoesDoDocumento);
                    },
                    RelatorioPreliminarConstatacao::setOrdem);
        }

        MesclaItensDocumento.mesclar(relatorio.getAnexosFinais(), dto.getAnexosFinais(),
                AnexoRelatorio::getId, a -> a.setId(null), null,
                (destino, origem) -> {
                    destino.setTitulo(origem.getTitulo());
                    destino.setTipo(origem.getTipo());
                    destino.setOrientacao(origem.getOrientacao());
                    destino.setContent(origem.getContent());
                },
                a -> a.setRelatorioPreliminar(relatorio),
                (a, posicao) -> a.setOrdem(posicao + 1));

        updateGerenciasDestinatarias(relatorio, dto);
    }

    private void updateGerenciasDestinatarias(RelatorioPreliminar relatorio, RelatorioPreliminar dto) {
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
     * Recomendação com id de outra constatação do mesmo documento é movida (mantém o id);
     * id de fora do documento vira recomendação nova.
     */
    private void mesclarRecomendacoes(RelatorioPreliminarConstatacao constatacao,
                                      List<RelatorioPreliminarRecomendacao> recebidas,
                                      Map<Long, RelatorioPreliminarRecomendacao> recomendacoesDoDocumento) {
        MesclaItensDocumento.mesclar(constatacao.getRecomendacoes(), recebidas,
                RelatorioPreliminarRecomendacao::getId, r -> r.setId(null), recomendacoesDoDocumento::get,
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
                RelatorioPreliminarRecomendacao::setOrdem);
    }
}
