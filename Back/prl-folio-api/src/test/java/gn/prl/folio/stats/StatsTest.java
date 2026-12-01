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
	}

	@AfterEach
	void republierTout() {
		jdbc.update("update projet set publie = true");
	}

	int vue(String chemin, String agent) throws Exception {
		try (var client = HttpClient.newHttpClient()) {
			var requete = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/stats/vue"))
				.header("Content-Type", "application/json")
				.header("User-Agent", agent)
				.POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(Map.of("chemin", chemin))))
				.build();
			return client.send(requete, HttpResponse.BodyHandlers.ofString()).statusCode();
		}
	}

	int vue(String chemin) throws Exception {
		return vue(chemin, "Mozilla/5.0 (X11; Linux x86_64) Firefox/140.0");
	}

	Integer total(String chemin) {
		return jdbc.query("select total from vue_jour where jour = ? and chemin = ?",
				r -> r.next() ? r.getInt(1) : null, LocalDate.now(ZoneId.of("Africa/Conakry")), chemin);
	}

	@Test
	void vueCompteeParJourEtChemin() throws Exception {
		assertThat(vue("/")).isEqualTo(204);
		assertThat(vue("/")).isEqualTo(204);
		assertThat(vue("/projets/aga")).isEqualTo(204);
		assertThat(total("/")).isEqualTo(2);
		assertThat(total("/projets/aga")).isEqualTo(1);
		// Pages anglaises, comptées à part.
		assertThat(vue("/en")).isEqualTo(204);
		assertThat(vue("/en/projects/aga")).isEqualTo(204);
		assertThat(total("/en")).isEqualTo(1);
		assertThat(total("/en/projects/aga")).isEqualTo(1);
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
	void robotIgnore() throws Exception {
		assertThat(vue("/", "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"))
			.isEqualTo(204);
		assertThat(vue("/", "facebookexternalhit/1.1 Slurp")).isEqualTo(204);
		assertThat(total("/")).isNull();
	}
}
