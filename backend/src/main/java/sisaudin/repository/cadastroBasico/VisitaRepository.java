package sisaudin.repository.cadastroBasico;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import sisaudin.model.cadastroBasico.Visita;
import java.util.List;

@Repository
public interface VisitaRepository extends JpaRepository<Visita, Long> {
    // findByItemTrabalhoId (sem "_") falha: o Spring Data resolve o campo transiente Documento.itemTrabalhoId.
    List<Visita> findByItemTrabalho_IdOrderByIdAsc(Long itemTrabalhoId);

    @Query("SELECT MAX(v.numero) FROM Visita v WHERE v.ano = :ano")
    Integer maiorNumeroDoAno(@Param("ano") Integer ano);
}
