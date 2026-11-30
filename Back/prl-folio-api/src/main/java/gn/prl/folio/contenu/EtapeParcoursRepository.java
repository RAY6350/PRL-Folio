package gn.prl.folio.contenu;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface EtapeParcoursRepository extends JpaRepository<EtapeParcours, Long> {

	@Query("""
			select e from EtapeParcours e order by
			case e.categorie when 'experience' then 0 when 'formation' then 1 else 2 end, e.ordre""")
	List<EtapeParcours> parOrdreDAffichage();
}
