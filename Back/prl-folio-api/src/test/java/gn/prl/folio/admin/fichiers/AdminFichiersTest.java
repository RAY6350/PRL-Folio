package gn.prl.folio.admin.fichiers;

import static org.assertj.core.api.Assertions.assertThat;

import gn.prl.folio.admin.ClientAdmin;
import gn.prl.folio.admin.TestAdmin;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Stream;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import tools.jackson.databind.ObjectMapper;

@TestAdmin
@SuppressWarnings("unchecked")
class AdminFichiersTest {

	@LocalServerPort
	int port;

	@Autowired
	ObjectMapper json;

	@Autowired
	JdbcTemplate jdbc;

	@Value("${fichiers.dir}")
	Path dossier;

	ClientAdmin admin;

	@BeforeEach
	void connexion() throws Exception {
		admin = ClientAdmin.connecte(port, json);
	}

	List<Path> contenuDuDossier() throws Exception {
		try (Stream<Path> tout = Files.walk(dossier)) {
			return tout.toList();
		}
	}

	int lignes() {
		return jdbc.queryForObject("select count(*) from fichier", Integer.class);
	}

	/** Refus attendu : statut, clé d'erreur, et rien d'écrit (ni disque, ni base). */
	void refuse(int statut, String usage, String nom, String type, byte[] contenu) throws Exception {
		var avant = contenuDuDossier();
		var lignesAvant = lignes();
		Map<String, Map<String, String>> r = admin.lire(admin.televerser(usage, nom, type, contenu), statut);
		assertThat(r.get("erreurs")).containsOnlyKeys("fichier");
		assertThat(contenuDuDossier()).isEqualTo(avant);
		assertThat(lignes()).isEqualTo(lignesAvant);
	}

	Map<String, Object> televerse(String usage, String nom, String type, byte[] contenu) throws Exception {
		return admin.lire(admin.televerser(usage, nom, type, contenu), 201);
	}

	@Test
	void htmlDeguiseEnWebpRefuse() throws Exception {
		refuse(400, "image", "photo.webp", "image/webp", "<html><body>piège</body></html>".getBytes());
	}

	@Test
	void svgRefuse() throws Exception {
		refuse(400, "image", "logo.svg", "image/svg+xml",
				"<svg xmlns=\"http://www.w3.org/2000/svg\"><script>alert(1)</script></svg>".getBytes());
	}

	@Test
	void fichierDePlusDe5Mo413() throws Exception {
		var contenu = new byte[5 * 1024 * 1024 + 1];
		System.arraycopy(DetectionTypeTest.webpVp8(10, 10), 0, contenu, 0, 30);
		refuse(413, "image", "grande.webp", "image/webp", contenu);
	}

	@Test
	void webpAccepteAvecDimensions() throws Exception {
		var contenu = DetectionTypeTest.webpVp8(1440, 900);
		var r = televerse("image", "capture.png", "application/octet-stream", contenu);
		assertThat(r).containsOnlyKeys("id", "src", "largeur", "hauteur");
		assertThat(r).containsEntry("src", "/api/fichiers/" + r.get("id"))
			.containsEntry("largeur", 1440)
			.containsEntry("hauteur", 900);
		var servi = admin.get("/api/fichiers/" + r.get("id"));
		assertThat(servi.statusCode()).isEqualTo(200);
		// Type détecté, pas celui annoncé par le navigateur ni l'extension.
		assertThat(servi.headers().firstValue("Content-Type")).hasValue("image/webp");
		assertThat(Files.readAllBytes(dossier.resolve((String) r.get("id")))).isEqualTo(contenu);
	}

	@Test
	void pngEtJpegAcceptes() throws Exception {
		assertThat(televerse("image", "a.png", "image/png", DetectionTypeTest.image("png", 3, 2)))
			.containsEntry("largeur", 3)
			.containsEntry("hauteur", 2);
		assertThat(televerse("image", "a.jpg", "image/jpeg", DetectionTypeTest.image("jpg", 5, 4)))
			.containsEntry("largeur", 5)
			.containsEntry("hauteur", 4);
	}

	@Test
	void imageIllisibleRefusee() throws Exception {
		refuse(400, "image", "a.png", "image/png", new byte[] { (byte) 0x89, 'P', 'N', 'G', 1, 2, 3 });
	}

	@Test
	void cvNonPdfRefuse() throws Exception {
		refuse(400, "cv", "cv.pdf", "application/pdf", DetectionTypeTest.image("png", 3, 2));
		refuse(400, "image", "photo.webp", "image/webp", "%PDF-1.4 faux".getBytes());
	}

	@Test
	void usageInconnuOuFichierManquant400() throws Exception {
		Map<String, Map<String, String>> r = admin.lire(admin.televerser("autre", "a.png", "image/png",
				DetectionTypeTest.image("png", 1, 1)), 400);
		assertThat(r.get("erreurs")).containsOnlyKeys("usage");
		refuse(400, "image", "vide.png", "image/png", new byte[0]);
	}

	@Test
	void cvRemplaceEtAncienSupprime() throws Exception {
		var ancien = jdbc.queryForObject("select cv_id::text from profil", String.class);
		var cheminAncien = jdbc.queryForObject("select chemin from fichier where id = ?::uuid", String.class, ancien);
		var contenu = "%PDF-1.4 nouveau CV".getBytes();
		var r = televerse("cv", "cv.pdf", "application/pdf", contenu);
		assertThat(r.get("src")).isNull();
		assertThat(r.get("largeur")).isNull();
		// Un PDF n'est jamais servi comme image.
		assertThat(admin.get("/api/fichiers/" + r.get("id")).statusCode()).isEqualTo(404);

		assertThat(admin.envoyer("PUT", "/api/admin/cv", Map.of("fichierId", r.get("id"))).statusCode())
			.isEqualTo(204);
		assertThat(admin.get("/api/cv").body()).isEqualTo("%PDF-1.4 nouveau CV");
		assertThat(jdbc.queryForObject("select count(*) from fichier where id = ?::uuid", Integer.class, ancien))
			.isZero();
		assertThat(dossier.resolve(cheminAncien)).doesNotExist();
	}

	@Test
	void cvDoitEtreUnPdfConnu() throws Exception {
		var image = televerse("image", "a.png", "image/png", DetectionTypeTest.image("png", 1, 1));
		Map<String, Map<String, String>> r = admin.lire(
				admin.envoyer("PUT", "/api/admin/cv", Map.of("fichierId", image.get("id"))), 400);
		assertThat(r.get("erreurs")).containsOnlyKeys("fichierId");
		assertThat(admin.envoyer("PUT", "/api/admin/cv", Map.of()).statusCode()).isEqualTo(400);
	}

	@Test
	void photoRemplaceeEtAncienneSupprimee() throws Exception {
		var nouvelle = televerse("image", "portrait.webp", "image/webp", DetectionTypeTest.webpVp8(480, 480));
		Map<String, Object> profil = new HashMap<>(admin.lire("/api/admin/profil"));
		var ancienne = profil.get("photoId");
		profil.put("photoId", nouvelle.get("id"));
		assertThat(admin.envoyer("PUT", "/api/admin/profil", profil).statusCode()).isEqualTo(200);
		Map<String, Object> publie = admin.lire("/api/public/profil");
		assertThat(((Map<String, Object>) publie.get("photo")).get("src")).isEqualTo(nouvelle.get("src"));
		assertThat(jdbc.queryForObject("select count(*) from fichier where id = ?::uuid", Integer.class, ancienne))
			.isZero();
	}

	@Test
	void photoOrigineRecreeSansToucherAuProfil() throws Exception {
		var avant = admin.<Map<String, Object>>lire("/api/admin/profil").get("photoId");
		Map<String, Object> r = admin.lire(admin.envoyer("POST", "/api/admin/fichiers/photo-origine", null), 201);
		assertThat(r.get("id")).isNotEqualTo(avant);
		assertThat(r.get("src")).isEqualTo("/api/fichiers/" + r.get("id"));
		assertThat(r).containsEntry("largeur", 480).containsEntry("hauteur", 480);
		// Le profil ne change qu'à l'enregistrement, comme après un téléversement.
		assertThat(admin.<Map<String, Object>>lire("/api/admin/profil").get("photoId")).isEqualTo(avant);
		var image = admin.get((String) r.get("src"));
		assertThat(image.statusCode()).isEqualTo(200);
		assertThat(image.headers().firstValue("Content-Type")).hasValue("image/webp");
	}
}
