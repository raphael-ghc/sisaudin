package sisaudin.service.cadastroBasico;

import java.util.ArrayList;
import java.util.List;
import java.util.function.BiConsumer;
import java.util.function.Consumer;
import java.util.function.Function;

/**
 * Mescla a lista de itens recebida da tela (informações, constatações, recomendações, reportes,
 * anexos) na lista gravada de um documento.
 *
 * Regras (correção de 24/11, docs/alteracoes-2026-11-24/CORRECAO-ARRASTO-ORDEM-NAF.md):
 * - Um id só atualiza o item que já está nesta lista. Id que não está nela (item arrastado da outra
 *   tabela, ou de outro documento) vira item novo: nunca se grava por cima de linha de outro documento.
 * - Exceção: {@code buscarMovido} acha o item no mesmo documento, em outra lista do mesmo tipo, e o move
 *   mantendo o id. Não use com lista {@code orphanRemoval = true}: o Hibernate apaga o item tirado da lista
 *   de origem mesmo que ele tenha entrado em outra (a recomendação levada para outra constatação sumia;
 *   10/12/2026). Por isso nenhum serviço usa mais: a recomendação levada vira item novo, com o mesmo conteúdo.
 * - A ordem é a posição na lista recebida.
 * - Itens gravados que não vieram na lista são removidos (como antes).
 */
final class MesclaItensDocumento {

    private MesclaItensDocumento() {
    }

    /**
     * @param gravados     lista da entidade gravada (é alterada)
     * @param recebidos    lista recebida da tela
     * @param getId        lê o id
     * @param limparId     zera o id do item recebido que vai ser criado
     * @param buscarMovido acha, pelo id, item do mesmo documento em outra lista; pode ser null
     * @param copiar       copia os campos (destino, origem); também mescla as listas filhas
     * @param ligar        liga o item (novo ou movido) ao pai desta lista; também prepara as filhas do novo
     * @param definirOrdem grava a posição (base 0)
     */
    static <T> void mesclar(List<T> gravados, List<T> recebidos,
                            Function<T, Long> getId, Consumer<T> limparId,
                            Function<Long, T> buscarMovido,
                            BiConsumer<T, T> copiar, Consumer<T> ligar,
                            BiConsumer<T, Integer> definirOrdem) {
        if (recebidos == null) {
            return;
        }
        List<T> entrada = new ArrayList<>(recebidos);
        List<T> anteriores = new ArrayList<>(gravados);
        if (gravados == recebidos) {
            // Item novo: a lista "gravada" é a própria lista recebida, ainda sem nada gravado.
            anteriores.clear();
        }

        List<T> resultado = new ArrayList<>();
        int posicao = 0;
        for (T recebido : entrada) {
            Long id = getId.apply(recebido);
            T alvo = id == null ? null : anteriores.stream()
                    .filter(g -> id.equals(getId.apply(g))).findFirst().orElse(null);
            if (alvo != null) {
                copiar.accept(alvo, recebido);
            } else {
                T movido = (id != null && buscarMovido != null) ? buscarMovido.apply(id) : null;
                if (movido != null) {
                    copiar.accept(movido, recebido);
                    ligar.accept(movido);
                    alvo = movido;
                } else {
                    limparId.accept(recebido);
                    ligar.accept(recebido);
                    alvo = recebido;
                }
            }
            final T escolhido = alvo;
            if (resultado.stream().anyMatch(r -> r == escolhido)) {
                continue; // id repetido na lista recebida: fica a primeira ocorrência
            }
            definirOrdem.accept(escolhido, posicao++);
            resultado.add(escolhido);
        }

        // Mantém a mesma coleção (o Hibernate acompanha a instância) e remove o que não veio.
        gravados.clear();
        gravados.addAll(resultado);
    }

    /** Remove o item da lista do pai anterior quando ele muda de pai. */
    static <T> void tirarDoPaiAnterior(List<T> listaAnterior, T item, List<T> listaNova) {
        if (listaAnterior != null && listaAnterior != listaNova) {
            listaAnterior.removeIf(e -> e == item);
        }
    }
}
