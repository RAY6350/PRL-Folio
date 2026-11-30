package gn.prl.folio.contenu;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProjetRepository extends JpaRepository<Projet, Long> {

	List<Projet> findByPublieTrueOrderByOrdre();

	Optional<Projet> findBySlugAndPublieTrue(String slug);

	Optional<Projet> findBySlug(String slug);

	List<Projet> findAllByOrderByOrdre();
}
