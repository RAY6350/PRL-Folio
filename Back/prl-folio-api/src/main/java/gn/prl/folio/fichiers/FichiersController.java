package gn.prl.folio.fichiers;

import gn.prl.folio.fichiers.StockageFichiers.FichierLu;
import gn.prl.folio.stats.EmpreinteVisiteur;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Duration;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Set;
import java.util.Optional;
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
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

@RestController
class FichiersController {

	private static final ZoneId ZONE = ZoneId.of("Africa/Conakry");

	private final StockageFichiers stockage;
	private final FichierRepository fichiers;
	private final JdbcTemplate jdbc;

	private final EmpreinteVisiteur empreintes;

	FichiersController(StockageFichiers stockage, FichierRepository fichiers, JdbcTemplate jdbc,
			EmpreinteVisiteur empreintes) {
		this.empreintes = empreintes;
		this.stockage = stockage;
		this.fichiers = fichiers;
		this.jdbc = jdbc;
	}

	/** Liste fermée : jamais de SVG (scripts) ni d'autre type servi comme image. */
	private static final Set<String> IMAGES = Set.of("image/webp", "image/png", "image/jpeg");

	/** Images seulement : le CV passe par /api/cv, qui le compte. */
	@GetMapping("/api/fichiers/{id}")
	ResponseEntity<Resource> fichier(@PathVariable UUID id) {
		return stockage.lire(id)
			.filter(lu -> IMAGES.contains(lu.typeMime()))
			.map(lu -> reponse(lu).cacheControl(CacheControl.maxAge(Duration.ofDays(7)).cachePublic())
				.body((Resource) new FileSystemResource(lu.chemin())))
			.orElse(ResponseEntity.notFound().build());
	}

	@GetMapping("/api/cv")
	ResponseEntity<Resource> cv(HttpServletRequest requete,
			@RequestHeader(value = "Range", required = false) String plage) {
		return envoyerCv(fichiers.cvDuProfil(), "cv-pepe-raymond-lamah.pdf", requete, plage);
	}

	/** CV anglais, compté avec le français. 404 s'il n'y en a pas (le profil anglais renvoie alors /api/cv). */
	@GetMapping("/api/cv/en")
	ResponseEntity<Resource> cvAnglais(HttpServletRequest requete,
			@RequestHeader(value = "Range", required = false) String plage) {
		return envoyerCv(fichiers.cvAnglaisDuProfil(), "cv-pepe-raymond-lamah-en.pdf", requete, plage);
	}

	private ResponseEntity<Resource> envoyerCv(Optional<Fichier> fichier, String nom, HttpServletRequest requete,
			String plage) {
		var cv = fichier.flatMap(stockage::lire);
		if (cv.isEmpty()) {
			return ResponseEntity.notFound().build();
		}
		// Un téléchargement = un GET entier ou depuis le premier octet ; ni les reprises, ni HEAD.
		if ("GET".equals(requete.getMethod()) && (plage == null || plage.strip().equals("bytes=0-"))) {
			compter(requete);
		}
		var lu = cv.get();
		return reponse(lu).cacheControl(CacheControl.noCache())
			.header("Content-Disposition",
					ContentDisposition.attachment().filename(nom).build().toString())
			.body(new FileSystemResource(lu.chemin()));
	}

	/** Une personne compte une fois par jour ; ni les robots, ni moi quand je suis connecté à l'administration. */
	private void compter(HttpServletRequest requete) {
		var jour = LocalDate.now(ZONE);
		var empreinte = requete.getUserPrincipal() == null ? empreintes.de(jour, requete) : null;
		if (empreinte != null && jdbc.update("""
				insert into vue_visiteur (jour, empreinte, cle, quand) values (?, ?, 'fichier:cv', now())
				on conflict do nothing""", jour, empreinte) == 1) {
			jdbc.update("""
					insert into telechargement_cv_jour (jour, total) values (?, 1)
					on conflict (jour) do update set total = telechargement_cv_jour.total + 1""", jour);
		}
	}

	private static ResponseEntity.BodyBuilder reponse(FichierLu lu) {
		return ResponseEntity.ok().contentType(MediaType.parseMediaType(lu.typeMime())).contentLength(lu.taille());
	}
}
