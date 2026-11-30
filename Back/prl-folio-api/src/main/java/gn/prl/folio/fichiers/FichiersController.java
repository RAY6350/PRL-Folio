package gn.prl.folio.fichiers;

import gn.prl.folio.fichiers.StockageFichiers.FichierLu;
import java.time.Duration;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.UUID;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

@RestController
class FichiersController {

	private static final ZoneId ZONE = ZoneId.of("Africa/Conakry");

	private final StockageFichiers stockage;
	private final FichierRepository fichiers;
	private final JdbcTemplate jdbc;

	FichiersController(StockageFichiers stockage, FichierRepository fichiers, JdbcTemplate jdbc) {
		this.stockage = stockage;
		this.fichiers = fichiers;
		this.jdbc = jdbc;
	}

	/** Images seulement : le CV passe par /api/cv, qui le compte. */
	@GetMapping("/api/fichiers/{id}")
	ResponseEntity<Resource> fichier(@PathVariable UUID id) {
		return stockage.lire(id)
			.filter(lu -> lu.typeMime().startsWith("image/"))
			.map(lu -> reponse(lu).cacheControl(CacheControl.maxAge(Duration.ofDays(7)).cachePublic())
				.body((Resource) new FileSystemResource(lu.chemin())))
			.orElse(ResponseEntity.notFound().build());
	}

	@GetMapping("/api/cv")
	ResponseEntity<Resource> cv() {
		var cv = fichiers.cvDuProfil().flatMap(stockage::lire);
		if (cv.isEmpty()) {
			return ResponseEntity.notFound().build();
		}
		jdbc.update("""
				insert into telechargement_cv_jour (jour, total) values (?, 1)
				on conflict (jour) do update set total = telechargement_cv_jour.total + 1""", LocalDate.now(ZONE));
		var lu = cv.get();
		return reponse(lu).cacheControl(CacheControl.noCache())
			.header("Content-Disposition",
					ContentDisposition.attachment().filename("cv-pepe-raymond-lamah.pdf").build().toString())
			.body(new FileSystemResource(lu.chemin()));
	}

	private static ResponseEntity.BodyBuilder reponse(FichierLu lu) {
		return ResponseEntity.ok().contentType(MediaType.parseMediaType(lu.typeMime())).contentLength(lu.taille());
	}
}
