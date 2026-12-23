package gn.prl.folio.admin.stats;

import static org.assertj.core.api.Assertions.assertThat;

import gn.prl.folio.admin.ClientAdmin;
import gn.prl.folio.admin.TestAdmin;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import tools.jackson.databind.ObjectMapper;

@TestAdmin
class AdminStatsTest {

	@LocalServerPort
	int port;

	@Autowired
	ObjectMapper json;

	@Autowired
	JdbcTemplate jdbc;

	ClientAdmin admin;

	final LocalDate aujourdhui = LocalDate.now(ZoneId.of("Africa/Conakry"));

	@BeforeEach
	void preparer() throws Exception {
		admin = ClientAdmin.connecte(port, json);
		jdbc.update("delete from vue_jour");
		jdbc.update("delete from mesure_jour");
		jdbc.update("delete from visiteur_jour");
		jdbc.update("delete from vue_visiteur");
		jdbc.update("delete from telechargement_cv_jour");
		jdbc.update("delete from message");
	}

	void vue(String chemin) throws Exception {
		vue(chemin, "Mozilla/5.0 Firefox/140.0");
	}

	void vue(String chemin, String agent) throws Exception {
		try (var client = HttpClient.newHttpClient()) {
			var r = client.send(HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/stats/vue"))
				.header("Content-Type", "application/json")
				.header("User-Agent", agent)
				.POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(Map.of("chemin", chemin))))
				.build(), HttpResponse.BodyHandlers.discarding());
			assertThat(r.statusCode()).isEqualTo(204);
		}
	}

	@Test
	void statsDuTableauDeBord() throws Exception {
		// Trois visites de « / » par le même navigateur : une seule vue.
		for (int i = 0; i < 3; i++) {
			vue("/");
		}
		vue("/", "Mozilla/5.0 Chrome/140.0");
		vue("/projets/aga");
		// Mon téléchargement (connecté) ne compte pas ; celui d'un anonyme compte.
		assertThat(admin.get("/api/cv").statusCode()).isEqualTo(200);
		assertThat(ClientAdmin.anonyme(port, json).get("/api/cv").statusCode()).isEqualTo(200);
		jdbc.update("""
				insert into message (nom, email, texte, lu) values ('A', 'a@exemple.gn', 'Message lu.', true),
				('B', 'b@exemple.gn', 'Message non lu.', false), ('C', 'c@exemple.gn', 'Autre non lu.', false)""");

		Map<String, Object> stats = admin.lire("/api/admin/stats");
		var jour = aujourdhui.toString();
		// Le journal porte des heures : vérifié à part.
		assertThat((List<?>) stats.remove("visites")).hasSize(2);
		assertThat(stats).isEqualTo(Map.of(
				"vuesParJour", List.of(Map.of("date", jour, "total", 3)),
				"vuesParPage", List.of(Map.of("chemin", "/", "total", 2), Map.of("chemin", "/projets/aga", "total", 1)),
				"cvParJour", List.of(Map.of("date", jour, "total", 1)),
				"messagesNonLus", 2,
				// Deux navigateurs : deux visiteurs ; aucune « entrée » : ni source ni appareil.
				"sources", List.of(),
				"appareils", List.of(),
				"visiteursParJour", List.of(Map.of("date", jour, "total", 2)),
				"actions", List.of()));
	}

	@Test
	void provenanceEtAppareilsDuTableauDeBord() throws Exception {
		jdbc.update("""
				insert into mesure_jour (jour, dimension, valeur, total) values
				(?, 'source', 'ref:linkedin', 5), (?, 'source', 'direct', 2), (?, 'source', 'ref:linkedin', 1),
				(?, 'source', 'google.com', 7), (?, 'appareil', 'mobile', 6), (?, 'appareil', 'ordinateur', 3)""",
				aujourdhui, aujourdhui, aujourdhui.minusDays(3), aujourdhui.minusDays(30), aujourdhui, aujourdhui);
		Map<String, Object> stats = admin.lire("/api/admin/stats");
		// Plus de visites d'abord ; « google.com » est hors de la fenêtre de 30 jours.
		assertThat(stats.get("sources")).isEqualTo(
				List.of(Map.of("valeur", "ref:linkedin", "total", 6), Map.of("valeur", "direct", "total", 2)));
		assertThat(stats.get("appareils")).isEqualTo(
				List.of(Map.of("valeur", "mobile", "total", 6), Map.of("valeur", "ordinateur", "total", 3)));
	}

	@Test
	void journalDesDernieresVisites() throws Exception {
		vue("/");
		vue("/projets/aga");
		vue("/", "Mozilla/5.0 (Linux; Android 14) Mobile Chrome/140.0");
		jdbc.update("update visiteur_jour set source = 'ref:orange' where appareil = 'mobile'");
		// Une ligne d'avant le journal (sans heure) n'y figure pas.
		jdbc.update("insert into visiteur_jour (jour, empreinte) values (?, 'ancienne')", aujourdhui);
		List<Map<String, Object>> visites = admin.<Map<String, List<Map<String, Object>>>>lire("/api/admin/stats")
			.get("visites");
		assertThat(visites).hasSize(2);
		// La plus récente d'abord.
		assertThat(visites.get(0)).containsEntry("appareil", "mobile")
			.containsEntry("source", "ref:orange")
			.containsEntry("pages", List.of("/"))
			.containsEntry("actions", List.of());
		assertThat(visites.get(1)).containsEntry("appareil", "ordinateur")
			.containsEntry("pages", List.of("/", "/projets/aga"));
		assertThat(visites.get(1).get("debut")).asString().startsWith(aujourdhui.toString());
	}

	@Test
	void remiseAZeroSansToucherAuxMessages() throws Exception {
		vue("/");
		assertThat(admin.get("/api/cv").statusCode()).isEqualTo(200);
		jdbc.update("insert into message (nom, email, texte) values ('A', 'a@exemple.gn', 'Message.')");
		assertThat(admin.envoyer("DELETE", "/api/admin/stats", null).statusCode()).isEqualTo(204);
		Map<String, Object> stats = admin.lire("/api/admin/stats");
		assertThat(stats.get("vuesParJour")).isEqualTo(List.of());
		assertThat(stats.get("cvParJour")).isEqualTo(List.of());
		assertThat(stats.get("visiteursParJour")).isEqualTo(List.of());
		assertThat(stats.get("messagesNonLus")).isEqualTo(1);
		// Après la remise à zéro, la même personne compte à nouveau.
		vue("/");
		assertThat(admin.<Map<String, Object>>lire("/api/admin/stats").get("vuesParJour"))
			.isEqualTo(List.of(Map.of("date", aujourdhui.toString(), "total", 1)));
	}

	@Test
	void fenetreDeJours() throws Exception {
		jdbc.update("insert into vue_jour (jour, chemin, total) values (?, '/', 5), (?, '/', 7), (?, '/', 2)",
				aujourdhui.minusDays(29), aujourdhui.minusDays(30), aujourdhui);
		jdbc.update("insert into telechargement_cv_jour (jour, total) values (?, 9)", aujourdhui.minusDays(40));
		Map<String, Object> trente = admin.lire("/api/admin/stats");
		assertThat(trente.get("vuesParJour")).isEqualTo(List.of(
				Map.of("date", aujourdhui.minusDays(29).toString(), "total", 5),
				Map.of("date", aujourdhui.toString(), "total", 2)));
		assertThat(trente.get("cvParJour")).isEqualTo(List.of());
		Map<String, Object> un = admin.lire("/api/admin/stats?jours=1");
		assertThat(un.get("vuesParPage")).isEqualTo(List.of(Map.of("chemin", "/", "total", 2)));
		Map<String, Object> an = admin.lire("/api/admin/stats?jours=365");
		assertThat(an.get("vuesParPage")).isEqualTo(List.of(Map.of("chemin", "/", "total", 14)));
		assertThat(an.get("cvParJour")).isEqualTo(List.of(Map.of("date", aujourdhui.minusDays(40).toString(), "total", 9)));
	}

	@Test
	void joursHorsLimites400() throws Exception {
		for (var jours : List.of("0", "366", "-3", "abc")) {
			Map<String, Map<String, String>> r = admin.lire(admin.get("/api/admin/stats?jours=" + jours), 400);
			assertThat(r.get("erreurs")).as(jours).containsOnlyKeys("jours");
		}
	}
}
