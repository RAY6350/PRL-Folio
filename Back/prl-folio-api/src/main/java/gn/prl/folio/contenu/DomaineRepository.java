package gn.prl.folio.contenu;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DomaineRepository extends JpaRepository<Domaine, String> {

	List<Domaine> findAllByOrderByOrdre();
}
