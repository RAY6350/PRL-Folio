package gn.prl.folio.contenu;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

interface ProjetRepository extends JpaRepository<Projet, Long> {

	List<Projet> findByPublieTrueOrderByOrdre();

	Optional<Projet> findBySlugAndPublieTrue(String slug);
}
