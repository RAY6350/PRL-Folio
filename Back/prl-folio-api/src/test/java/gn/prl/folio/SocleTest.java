package gn.prl.folio;

import static org.assertj.core.api.Assertions.assertThat;

import io.zonky.test.db.AutoConfigureEmbeddedDatabase;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureEmbeddedDatabase
@ActiveProfiles("test")
class SocleTest {

	@LocalServerPort
	int port;

	@Autowired
	JdbcTemplate jdbc;

	HttpResponse<String> get(String chemin) throws Exception {
		try (var client = HttpClient.newHttpClient()) {
			return client.send(HttpRequest.newBuilder(URI.create("http://localhost:" + port + chemin)).build(),
					HttpResponse.BodyHandlers.ofString());
		}
	}

	@Test
	void santeRepondUp() throws Exception {
		var reponse = get("/actuator/health");
		assertThat(reponse.statusCode()).isEqualTo(200);
		assertThat(reponse.body()).contains("UP");
	}

	@Test
	void flywayAAppliqueV1() {
		assertThat(jdbc.queryForObject("select count(*) from flyway_schema_history where version = '1'", Integer.class))
			.isEqualTo(1);
	}

	@Test
	void lesAutresPointsActuatorSontFermes() throws Exception {
		assertThat(get("/actuator/env").statusCode()).isIn(401, 404);
	}

	@Test
	void routeProtegeeRepond401EnJsonSansRedirection() throws Exception {
		var reponse = get("/api/admin/moi");
		assertThat(reponse.statusCode()).isEqualTo(401);
		assertThat(reponse.headers().firstValue("Content-Type")).hasValueSatisfying(t -> assertThat(t).contains("json"));
		assertThat(reponse.headers().firstValue("WWW-Authenticate")).isEmpty();
	}

	@Test
	void routePubliqueInconnueRepond404EtNon401() throws Exception {
		assertThat(get("/api/public/inexistant").statusCode()).isEqualTo(404);
	}
}
