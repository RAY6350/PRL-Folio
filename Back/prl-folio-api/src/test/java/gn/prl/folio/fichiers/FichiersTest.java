package gn.prl.folio.fichiers;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import io.zonky.test.db.AutoConfigureEmbeddedDatabase;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureEmbeddedDatabase
@ActiveProfiles("test")
class FichiersTest {

	// FICHIERS_DIR = <temp>/fichiers ; <temp>/x sert de cible « hors dossier ».
	@TempDir
	static Path temp;

	@DynamicPropertySource
	static void dossier(DynamicPropertyRegistry registry) {
		registry.add("fichiers.dir", () -> temp.resolve("fichiers").toString());
	}

	@LocalServerPort
	int port;

	@Autowired
	JdbcTemplate jdbc;

	@Autowired
	StockageFichiers stockage;

	@Autowired
	AmorceFichiers amorce;

	HttpResponse<byte[]> get(String chemin, String... entetes) throws Exception {
		try (var client = HttpClient.newHttpClient()) {
			var requete = HttpRequest.newBuilder(URI.create("http://localhost:" + port + chemin));
			if (entetes.length > 0) {
				requete.headers(entetes);
			}
			return client.send(requete.build(), HttpResponse.BodyHandlers.ofByteArray());
		}
	}

	Integer cvDuJour() {
		return jdbc.query("select total from telechargement_cv_jour where jour = ?",
				r -> r.next() ? r.getInt(1) : 0, LocalDate.now(ZoneId.of("Africa/Conakry")));
	}

	@Test
	void amorceCopieeDansLeDossier() {
		assertThat(temp.resolve("fichiers/amorce/pepe-raymond-lamah.webp")).hasSize(26060);
		assertThat(temp.resolve("fichiers/amorce/cv-pepe-raymond-lamah.pdf")).hasSize(998105);
		assertThat(temp.resolve("fichiers/amorce/aga-1.webp")).hasSize(59330);
		assertThat(temp.resolve("fichiers/amorce/ansg-1.webp")).hasSize(81534);
	}

	@Test
	void photoServieAvecCache() throws Exception {
		var reponse = get("/api/fichiers/00000000-0000-4000-8000-000000000001");
		assertThat(reponse.statusCode()).isEqualTo(200);
		assertThat(reponse.headers().firstValue("Content-Type")).hasValue("image/webp");
		assertThat(reponse.headers().firstValue("Cache-Control"))
			.hasValueSatisfying(c -> assertThat(c).contains("max-age=604800").contains("public"));
		assertThat(reponse.body()).hasSize(26060);
	}

	@Test
	void cvTelechargeEtCompte() throws Exception {
		var jour = LocalDate.now(ZoneId.of("Africa/Conakry"));
		jdbc.update("delete from telechargement_cv_jour");
		jdbc.update("delete from vue_visiteur");
		// Un robot reçoit le fichier sans être compté.
		assertThat(get("/api/cv", "User-Agent", "LinkedInBot/1.0").statusCode()).isEqualTo(200);
		assertThat(cvDuJour()).isZero();
		for (int i = 0; i < 2; i++) {
			var reponse = get("/api/cv");
			assertThat(reponse.statusCode()).isEqualTo(200);
			assertThat(reponse.headers().firstValue("Content-Type")).hasValue("application/pdf");
			assertThat(reponse.headers().firstValue("Content-Disposition"))
				.hasValue("attachment; filename=\"cv-pepe-raymond-lamah.pdf\"");
			assertThat(reponse.headers().firstValue("Cache-Control")).hasValue("no-cache");
			assertThat(reponse.body()).hasSize(998105);
		}
		assertThat(jdbc.queryForObject("select total from telechargement_cv_jour where jour = ?", Integer.class, jour))
			.isEqualTo(1);
	}

	@Test
	void fichierInconnu404() throws Exception {
		assertThat(get("/api/fichiers/" + UUID.randomUUID()).statusCode()).isEqualTo(404);
	}

	@Test
	void cvNonServiCommeImage() throws Exception {
		assertThat(get("/api/fichiers/00000000-0000-4000-8000-000000000002").statusCode()).isEqualTo(404);
	}

	@Test
	void cheminHorsDossierImpossible() throws Exception {
		Files.writeString(temp.resolve("x"), "secret");
		var id = UUID.randomUUID();
		jdbc.update("insert into fichier (id, nom_origine, type_mime, taille, chemin) values (?, 'x', 'image/webp', 6, '../x')",
				id);
		try {
			assertThat(stockage.lire(id)).isEmpty();
			assertThat(get("/api/fichiers/" + id).statusCode()).isEqualTo(404);
		}
		finally {
			jdbc.update("delete from fichier where id = ?", id);
		}
	}

	@Test
	void enregistrerPuisLire() throws Exception {
		var fichier = stockage.enregistrer(new byte[] { 1, 2, 3 }, "a.png", "image/png", 4, 5);
		try {
			var lu = stockage.lire(fichier.getId()).orElseThrow();
			assertThat(lu.typeMime()).isEqualTo("image/png");
			assertThat(lu.taille()).isEqualTo(3);
			assertThat(Files.readAllBytes(lu.chemin())).containsExactly(1, 2, 3);
			assertThat(jdbc.queryForList("select largeur, hauteur from fichier where id = ?", fichier.getId()))
				.containsExactly(Map.of("largeur", 4, "hauteur", 5));
		}
		finally {
			jdbc.update("delete from fichier where id = ?", fichier.getId());
		}
		assertThat(fichiersOrdinaires()).noneMatch(n -> n.endsWith(".tmp"));
	}

	List<String> fichiersOrdinaires() throws Exception {
		try (var liste = Files.list(temp.resolve("fichiers"))) {
			return liste.filter(Files::isRegularFile).map(f -> f.getFileName().toString()).toList();
		}
	}

	@Test
	void enregistrementEchoueSansRienLaisser() throws Exception {
		var avant = fichiersOrdinaires();
		// nom_origine « not null » : l'insertion échoue après l'écriture du fichier temporaire.
		assertThatThrownBy(() -> stockage.enregistrer(new byte[] { 1 }, null, "image/png", 1, 1))
			.isInstanceOf(RuntimeException.class);
		assertThat(fichiersOrdinaires()).isEqualTo(avant);
	}

	@Test
	void nosniffSurLesFichiersEtLeCv() throws Exception {
		assertThat(get("/api/fichiers/00000000-0000-4000-8000-000000000001").headers()
			.firstValue("X-Content-Type-Options")).hasValue("nosniff");
		assertThat(get("/api/cv").headers().firstValue("X-Content-Type-Options")).hasValue("nosniff");
	}

	@Test
	void typeHorsListeNonServi() throws Exception {
		var id = UUID.randomUUID();
		Files.writeString(temp.resolve("fichiers").resolve(id.toString()), "<svg xmlns=\"http://www.w3.org/2000/svg\"/>");
		jdbc.update("insert into fichier (id, nom_origine, type_mime, taille, chemin) values (?, 'x.svg', 'image/svg+xml', 41, ?)",
				id, id.toString());
		try {
			assertThat(get("/api/fichiers/" + id).statusCode()).isEqualTo(404);
		}
		finally {
			jdbc.update("delete from fichier where id = ?", id);
		}
	}

	@Test
	void cvCompteSeulementAuPremierOctet() throws Exception {
		jdbc.update("delete from telechargement_cv_jour");
		jdbc.update("delete from vue_visiteur");
		assertThat(get("/api/cv", "Range", "bytes=100-199").statusCode()).isEqualTo(206);
		assertThat(cvDuJour()).isZero();
		assertThat(get("/api/cv", "Range", "bytes=0-").statusCode()).isIn(200, 206);
		assertThat(cvDuJour()).isEqualTo(1);
	}

	@Test
	void amorceNEcrasePasUnFichierExistant() throws Exception {
		var photo = temp.resolve("fichiers/amorce/aga-1.webp");
		Files.writeString(photo, "remplacé à la main");
		try {
			amorce.run(null);
			assertThat(photo).hasContent("remplacé à la main");
		}
		finally {
			Files.delete(photo);
			amorce.run(null);
		}
		assertThat(photo).hasSize(59330);
		try (var liste = Files.list(temp.resolve("fichiers/amorce"))) {
			assertThat(liste.map(f -> f.getFileName().toString())).noneMatch(n -> n.endsWith(".tmp"));
		}
	}
}
