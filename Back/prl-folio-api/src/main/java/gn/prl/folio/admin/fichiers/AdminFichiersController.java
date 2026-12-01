package gn.prl.folio.admin.fichiers;

import gn.prl.folio.admin.ErreurSaisie;
import gn.prl.folio.fichiers.StockageFichiers;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.io.IOException;
import java.util.List;
import java.util.UUID;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
class AdminFichiersController {

	private static final String PDF = "application/pdf";

	private static final String PHOTO_ORIGINE = "amorce/pepe-raymond-lamah.webp";

	private static final String FORMAT = "Format refusé : WebP, PNG ou JPEG pour une image, PDF pour le CV.";

	/** « src » est nul pour un PDF : il n'est servi que par /api/cv, une fois devenu le CV du profil. */
	record Televerse(UUID id, String src, Integer largeur, Integer hauteur) {
	}

	/** langue : « en » pour le CV anglais, sinon le CV français. */
	record ChoixCv(@NotNull(message = "Choisissez un fichier PDF.") UUID fichierId, String langue) {
	}

	private final StockageFichiers stockage;

	private final JdbcTemplate jdbc;

	AdminFichiersController(StockageFichiers stockage, JdbcTemplate jdbc) {
		this.stockage = stockage;
		this.jdbc = jdbc;
	}

	/** Rien n'est écrit tant que le type (premiers octets) et l'en-tête de l'image ne sont pas validés. */
	@PostMapping("/api/admin/fichiers")
	@ResponseStatus(HttpStatus.CREATED)
	Televerse televerser(@RequestParam(required = false) MultipartFile fichier,
			@RequestParam(required = false) String usage) throws IOException {
		if (!"image".equals(usage) && !"cv".equals(usage)) {
			throw new ErreurSaisie("usage", "Usage attendu : image ou cv.");
		}
		if (fichier == null || fichier.isEmpty()) {
			throw new ErreurSaisie("fichier", "Choisissez un fichier.");
		}
		var contenu = fichier.getBytes();
		var type = DetectionType.detecter(contenu).orElseThrow(() -> new ErreurSaisie("fichier", FORMAT));
		if ("cv".equals(usage) != PDF.equals(type)) {
			throw new ErreurSaisie("fichier", "cv".equals(usage) ? "Le CV doit être un PDF." : FORMAT);
		}
		var dimensions = PDF.equals(type) ? null
				: DetectionType.dimensions(contenu, type)
					.orElseThrow(() -> new ErreurSaisie("fichier", "Image illisible."));
		var nom = fichier.getOriginalFilename() == null ? "fichier" : fichier.getOriginalFilename();
		var f = stockage.enregistrer(contenu, nom.length() > 200 ? nom.substring(0, 200) : nom, type,
				dimensions == null ? null : dimensions.largeur(), dimensions == null ? null : dimensions.hauteur());
		return new Televerse(f.getId(), dimensions == null ? null : "/api/fichiers/" + f.getId(), f.getLargeur(),
				f.getHauteur());
	}

	/**
	 * Recrée la photo d'origine (celle du CV, livrée avec l'application) comme nouveau fichier, sans toucher au
	 * profil : comme après un téléversement, le profil ne change qu'à « Enregistrer ».
	 */
	@PostMapping("/api/admin/fichiers/photo-origine")
	@ResponseStatus(HttpStatus.CREATED)
	Televerse photoOrigine() throws IOException {
		byte[] contenu;
		try (var entree = new ClassPathResource(PHOTO_ORIGINE).getInputStream()) {
			contenu = entree.readAllBytes();
		}
		var f = stockage.enregistrer(contenu, "pepe-raymond-lamah.webp", "image/webp", 480, 480);
		return new Televerse(f.getId(), "/api/fichiers/" + f.getId(), f.getLargeur(), f.getHauteur());
	}

	/** Remplace le CV du profil ; l'ancien, s'il n'est plus utilisé, est supprimé. */
	@PutMapping("/api/admin/cv")
	@Transactional
	ResponseEntity<Void> choisirCv(@Valid @RequestBody ChoixCv choix) {
		var id = stockage.trouver(choix.fichierId())
			.filter(f -> PDF.equals(f.getTypeMime()))
			.orElseThrow(() -> new ErreurSaisie("fichierId", "PDF inconnu : téléversez-le d'abord."))
			.getId();
		// Nom de colonne choisi ici, jamais tiré de la requête.
		var colonne = "en".equals(choix.langue()) ? "cv_en_id" : "cv_id";
		var ancien = jdbc.queryForObject("select " + colonne + " from profil where id = 1", UUID.class);
		jdbc.update("update profil set " + colonne + " = ? where id = 1", id);
		if (ancien != null && !ancien.equals(id)) {
			stockage.supprimerOrphelins(List.of(ancien));
		}
		return ResponseEntity.noContent().build();
	}
}
