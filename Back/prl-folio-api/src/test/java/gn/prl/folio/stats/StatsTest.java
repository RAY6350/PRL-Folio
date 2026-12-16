package gn.prl.folio.stats;

import static org.assertj.core.api.Assertions.assertThat;

import io.zonky.test.db.AutoConfigureEmbeddedDatabase;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Map;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureEmbeddedDatabase
@ActiveProfiles("test")
class StatsTest {

	@LocalServerPort
	int port;

	@Autowired
	JdbcTemplate jdbc;

	@Autowired
	ObjectMapper json;

	@BeforeEach
	void vider() {
		jdbc.update("delete from vue_jour");
		jdbc.update("delete from mesure_jour");
		jdbc.update("delete from visiteur_jour");
		jdbc.update("delete from vue_visiteur");
	}

	@AfterEach
	void republierTout() {
		jdbc.update("update projet set publie = true");
	}

	static final String ORDINATEUR = "Mozilla/5.0 (X11; Linux x86_64) Firefox/140.0";

	static final String MOBILE = "Mozilla/5.0 (Linux; Android 14; Pixel 8) Mobile Chrome/140.0";

	int vue(Map<String, Object> corps, String agent) throws Exception {
		try (var client = HttpClient.newHttpClient()) {
			var requete = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/stats/vue"))
				.header("Content-Type", "application/json")
				.header("User-Agent", agent)
				.POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(corps)))
				.build();
			return client.send(requete, HttpResponse.BodyHandlers.ofString()).statusCode();
		}
	}

	int vue(String chemin, String agent) throws Exception {
		return vue(Map.of("chemin", chemin), agent);
	}

	int vue(String chemin) throws Exception {
		return vue(chemin, ORDINATEUR);
	}

	/** Première page d'un chargement du site : porte la provenance. */
	int entree(String ref, String referent, String agent) throws Exception {
		var corps = new java.util.HashMap<String, Object>();
		corps.put("chemin", "/");
		corps.put("entree", true);
		corps.put("ref", ref);
		corps.put("referent", referent);
		return vue(corps, agent);
	}

	Map<String, Integer> mesures(String dimension) {
		var r = new java.util.TreeMap<String, Integer>();
		jdbc.query("select valeur, sum(total) from mesure_jour where dimension = ? group by valeur",
				rs -> {
					r.put(rs.getString(1), rs.getInt(2));
				}, dimension);
		return r;
	}

	Integer total(String chemin) {
		return jdbc.query("select total from vue_jour where jour = ? and chemin = ?",
				r -> r.next() ? r.getInt(1) : null, LocalDate.now(ZoneId.of("Africa/Conakry")), chemin);
	}

	@Test
	void vueCompteeParJourEtChemin() throws Exception {
		assertThat(vue("/")).isEqualTo(204);
		assertThat(vue("/", MOBILE)).isEqualTo(204);
		assertThat(vue("/projets/aga")).isEqualTo(204);
		assertThat(total("/")).isEqualTo(2);
		assertThat(total("/projets/aga")).isEqualTo(1);
		// Pages anglaises, comptées à part.
		assertThat(vue("/en")).isEqualTo(204);
		assertThat(vue("/en/projects/aga")).isEqualTo(204);
		assertThat(total("/en")).isEqualTo(1);
		assertThat(total("/en/projects/aga")).isEqualTo(1);
		// CV en ligne, français et anglais.
		assertThat(vue("/cv")).isEqualTo(204);
		assertThat(vue("/en/cv")).isEqualTo(204);
		assertThat(total("/cv")).isEqualTo(1);
		assertThat(total("/en/cv")).isEqualTo(1);
		// Version DevOps du CV.
		assertThat(vue("/cv/devops")).isEqualTo(204);
		assertThat(vue("/en/cv/devops")).isEqualTo(204);
		assertThat(total("/cv/devops")).isEqualTo(1);
		assertThat(total("/en/cv/devops")).isEqualTo(1);
	}

	@Test
	void cheminInconnuOuDepublieIgnore() throws Exception {
		jdbc.update("update projet set publie = false where slug = 'ansg'");
		for (var chemin : new String[] { "/admin", "/projets/inconnu", "/xyz", "/projets/ansg", "/projets/aga/",
				"/projets/", "/en/projets/aga", "/en/projects/ansg", "/en/", "/" + "a".repeat(250) }) {
			assertThat(vue(chemin)).isEqualTo(204);
		}
		assertThat(jdbc.queryForObject("select count(*) from vue_jour", Integer.class)).isZero();
	}

	@Test
	void provenanceEtAppareilSeulementALEntree() throws Exception {
		assertThat(entree("LinkedIn", "www.linkedin.com", MOBILE)).isEqualTo(204);
		assertThat(entree(null, "www.Google.com", ORDINATEUR)).isEqualTo(204);
		assertThat(entree(null, null, ORDINATEUR + " autre")).isEqualTo(204);
		// Pas la première page du chargement : vue comptée, mais ni provenance ni appareil.
		assertThat(vue("/projets/aga", MOBILE)).isEqualTo(204);
		// Le lien de suivi passe avant le site référent ; le site référent est ramené à son nom.
		assertThat(mesures("source")).isEqualTo(Map.of("ref:linkedin", 1, "google.com", 1, "direct", 1));
		assertThat(mesures("appareil")).isEqualTo(Map.of("mobile", 1, "ordinateur", 2));
		assertThat(total("/projets/aga")).isEqualTo(1);
	}

	@Test
	void provenanceInvalideRamenee() throws Exception {
		assertThat(entree("a b;drop", "javascript:alert(1)", ORDINATEUR)).isEqualTo(204);
		// Lien de suivi invalide mais site référent valide : on garde le site référent.
		assertThat(entree("x".repeat(80), "exemple.org", MOBILE)).isEqualTo(204);
		assertThat(mesures("source")).isEqualTo(Map.of("direct", 1, "exemple.org", 1));
	}

	@Test
	void sourcesDuJourPlafonnees() throws Exception {
		var jour = LocalDate.now(ZoneId.of("Africa/Conakry"));
		for (int i = 0; i < 100; i++) {
			jdbc.update("insert into mesure_jour (jour, dimension, valeur, total) values (?, 'source', ?, 1)", jour,
					"ref:s" + i);
		}
		assertThat(entree("nouveau", null, ORDINATEUR)).isEqualTo(204);
		// Une source déjà connue continue d'être comptée ; une nouvelle va dans « autres ».
		assertThat(entree("s7", null, MOBILE)).isEqualTo(204);
		var sources = mesures("source");
		assertThat(sources).containsEntry("autres", 1).containsEntry("ref:s7", 2).doesNotContainKey("ref:nouveau");
	}

	@Test
	void visiteursDifferentsParJourSansIp() throws Exception {
		vue("/");
		vue("/projets/aga");
		vue("/", MOBILE);
		assertThat(jdbc.queryForObject("select count(*) from visiteur_jour", Integer.class)).isEqualTo(2);
		// Une empreinte courte, jamais l'IP en clair.
		assertThat(jdbc.queryForList("select empreinte from visiteur_jour", String.class))
			.allSatisfy(e -> assertThat(e).matches("[0-9a-f]{16}"));
	}

	@Test
	void rechargerOuRevenirNeRecomptePasLeMemeJour() throws Exception {
		entree(null, null, ORDINATEUR);
		entree("linkedin", null, ORDINATEUR);
		vue("/projets/aga");
		vue("/projets/aga");
		assertThat(total("/")).isEqualTo(1);
		assertThat(total("/projets/aga")).isEqualTo(1);
		// Une visite par personne : la provenance retenue est celle de sa première arrivée.
		assertThat(mesures("source")).isEqualTo(Map.of("direct", 1));
		assertThat(mesures("appareil")).isEqualTo(Map.of("ordinateur", 1));
	}

	@Test
	void auJournalLeLienDeSuiviLEmporte() throws Exception {
		entree(null, null, ORDINATEUR);
		entree("orange", null, ORDINATEUR);
		entree(null, "google.com", ORDINATEUR);
		assertThat(jdbc.queryForList("select source from visiteur_jour", String.class)).containsExactly("ref:orange");
	}

	@Test
	void signesDInteretUneFoisParVisiteur() throws Exception {
		assertThat(vue(Map.of("action", "courriel"), ORDINATEUR)).isEqualTo(204);
		vue(Map.of("action", "courriel"), ORDINATEUR);
		vue(Map.of("action", "courriel"), MOBILE);
		vue(Map.of("action", "site"), MOBILE);
		assertThat(vue(Map.of("action", "autre chose"), MOBILE)).isEqualTo(204);
		assertThat(mesures("action")).isEqualTo(Map.of("courriel", 2, "site", 1));
		// Un clic n'est pas une page vue.
		assertThat(jdbc.queryForObject("select count(*) from vue_jour", Integer.class)).isZero();
	}

	@Test
	void robotIgnore() throws Exception {
		assertThat(vue("/", "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"))
			.isEqualTo(204);
		assertThat(vue("/", "facebookexternalhit/1.1 Slurp")).isEqualTo(204);
		assertThat(total("/")).isNull();
	}
}
