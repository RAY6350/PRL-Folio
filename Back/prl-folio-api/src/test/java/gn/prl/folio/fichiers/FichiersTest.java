package gn.prl.folio.fichiers;

import static org.assertj.core.api.Assertions.assertThat;

import io.zonky.test.db.AutoConfigureEmbeddedDatabase;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.time.ZoneId;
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

	HttpResponse<byte[]> get(String chemin) throws Exception {
		try (var client = HttpClient.newHttpClient()) {
			return client.send(HttpRequest.newBuilder(URI.create("http://localhost:" + port + chemin)).build(),
					HttpResponse.BodyHandlers.ofByteArray());
		}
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
			.isEqualTo(2);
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
		var fichier = stockage.enregistrer(new byte[] { 1, 2, 3 }, "a.png", "image/png");
		try {
			var lu = stockage.lire(fichier.getId()).orElseThrow();
			assertThat(lu.typeMime()).isEqualTo("image/png");
			assertThat(lu.taille()).isEqualTo(3);
			assertThat(Files.readAllBytes(lu.chemin())).containsExactly(1, 2, 3);
		}
		finally {
			jdbc.update("delete from fichier where id = ?", fichier.getId());
		}
	}
}
