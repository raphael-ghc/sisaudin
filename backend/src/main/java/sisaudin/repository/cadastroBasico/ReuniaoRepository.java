package sisaudin.repository.cadastroBasico;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import sisaudin.model.cadastroBasico.Reuniao;
import java.util.List;

@Repository
public interface ReuniaoRepository extends JpaRepository<Reuniao, Long> {
    // findByItemTrabalhoId (sem "_") falha: o Spring Data resolve o campo transiente Documento.itemTrabalhoId.
    List<Reuniao> findByItemTrabalho_IdOrderByIdAsc(Long itemTrabalhoId);

    @Query("SELECT MAX(r.numero) FROM Reuniao r WHERE r.ano = :ano")
    Integer maiorNumeroDoAno(@Param("ano") Integer ano);
}
