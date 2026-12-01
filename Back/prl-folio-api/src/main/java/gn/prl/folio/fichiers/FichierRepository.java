package gn.prl.folio.fichiers;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

interface FichierRepository extends JpaRepository<Fichier, UUID> {

	@Query("select p.cv from Profil p where p.id = 1")
	Optional<Fichier> cvDuProfil();

	@Query("select p.cvEn from Profil p where p.id = 1")
	Optional<Fichier> cvAnglaisDuProfil();
}
