package gn.prl.folio.admin;

import static org.assertj.core.api.Assertions.assertThat;

import io.zonky.test.db.AutoConfigureEmbeddedDatabase;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Instant;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;

/** Second facteur activé : le bon mot de passe ne suffit plus. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
		properties = "admin.totp-secret=GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ")
@AutoConfigureEmbeddedDatabase
@ActiveProfiles("test")
class ConnexionDoubleFacteurTest {

	@LocalServerPort
	int port;

	private int connexion(String code) throws Exception {
		var corps = """
				{"email":"%s","motDePasse":"%s","code":"%s"}""".formatted(ConnexionTest.EMAIL, ConnexionTest.MDP, code);
		try (var client = HttpClient.newHttpClient()) {
			var requete = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/admin/connexion"))
				.header("Content-Type", "application/json")
				.POST(HttpRequest.BodyPublishers.ofString(corps))
				.build();
			return client.send(requete, HttpResponse.BodyHandlers.ofString()).statusCode();
		}
	}

	@Test
	void leCodeEstExige() throws Exception {
		var cle = Totp.decoder("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
		assertThat(connexion("")).isEqualTo(401);
		assertThat(connexion(Totp.code(cle, Instant.now().getEpochSecond() / 30))).isEqualTo(204);
	}

}
