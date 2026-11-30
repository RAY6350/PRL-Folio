package gn.prl.folio.contact;

import static org.assertj.core.api.Assertions.assertThat;

import io.zonky.test.db.AutoConfigureEmbeddedDatabase;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.HashMap;
import java.util.Map;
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
@SuppressWarnings("unchecked")
class ContactTest {

	@LocalServerPort
	int port;

	@Autowired
	JdbcTemplate jdbc;

	@Autowired
	ObjectMapper json;

	@Autowired
	LimiteurParIp limiteur;

	@BeforeEach
	void vider() {
		jdbc.update("delete from message");
		limiteur.reinitialiser();
	}

	static Map<String, Object> demande() {
		var corps = new HashMap<String, Object>();
		corps.put("nom", "Awa Camara");
		corps.put("email", "awa@exemple.gn");
		corps.put("entreprise", "Exemple SA");
		corps.put("message", "Bonjour, je souhaite échanger sur un poste d'administrateur systèmes.");
		corps.put("siteWeb", "");
		corps.put("ouvertDepuisMs", 15000);
		return corps;
	}

	HttpResponse<String> envoyer(Map<String, Object> corps, String ip) throws Exception {
		try (var client = HttpClient.newHttpClient()) {
			var requete = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/contact"))
				.header("Content-Type", "application/json")
				.header("X-Forwarded-For", ip + ", 10.0.0.1")
				.POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(corps)))
				.build();
			return client.send(requete, HttpResponse.BodyHandlers.ofString());
		}
	}

	int messages() {
		return jdbc.queryForObject("select count(*) from message", Integer.class);
	}

	@Test
	void messageValideEnregistreNonLu() throws Exception {
		assertThat(envoyer(demande(), "203.0.113.1").statusCode()).isEqualTo(201);
		var ligne = jdbc.queryForMap("select * from message");
		assertThat(ligne.get("nom")).isEqualTo("Awa Camara");
		assertThat(ligne.get("email")).isEqualTo("awa@exemple.gn");
		assertThat(ligne.get("entreprise")).isEqualTo("Exemple SA");
		assertThat(ligne.get("lu")).isEqualTo(false);
		assertThat(ligne.get("recu_le")).isNotNull();
		assertThat(ligne.keySet()).containsExactlyInAnyOrder("id", "nom", "email", "entreprise", "texte", "recu_le",
				"lu");
	}

	@Test
	void champPiegeOuTropRapideIgnoreSansErreur() throws Exception {
		var piege = demande();
		piege.put("siteWeb", "x");
		var reponse = envoyer(piege, "203.0.113.2");
		assertThat(reponse.statusCode()).isEqualTo(202);
		assertThat(reponse.body()).isEmpty();

		var rapide = demande();
		rapide.put("ouvertDepuisMs", 500);
		assertThat(envoyer(rapide, "203.0.113.2").statusCode()).isEqualTo(202);
		assertThat(messages()).isZero();
	}

	@Test
	void messageTropLongRefuse() throws Exception {
		var corps = demande();
		corps.put("message", "a".repeat(3001));
		corps.put("email", "pas-un-email");
		var reponse = envoyer(corps, "203.0.113.3");
		assertThat(reponse.statusCode()).isEqualTo(400);
		Map<String, Object> erreurs = (Map<String, Object>) json.readValue(reponse.body(), Map.class).get("erreurs");
		assertThat(erreurs).containsOnlyKeys("message", "email");
		assertThat(messages()).isZero();
	}

	@Test
	void sixiemeMessageDeLHeure429() throws Exception {
		for (int i = 0; i < 5; i++) {
			assertThat(envoyer(demande(), "203.0.113.4").statusCode()).isEqualTo(201);
		}
		assertThat(envoyer(demande(), "203.0.113.4").statusCode()).isEqualTo(429);
		assertThat(envoyer(demande(), "203.0.113.5").statusCode()).isEqualTo(201);
		assertThat(messages()).isEqualTo(6);
	}

	@Test
	void htmlStockeTelQuel() throws Exception {
		var corps = demande();
		corps.put("message", "<script>alert('x')</script> et un texte assez long.");
		assertThat(envoyer(corps, "203.0.113.6").statusCode()).isEqualTo(201);
		assertThat(jdbc.queryForObject("select texte from message", String.class))
			.isEqualTo("<script>alert('x')</script> et un texte assez long.");
	}

	@Test
	void fenetreGlissante() {
		var maintenant = new Instant[] { Instant.parse("2026-11-30T10:00:00Z") };
		var horloge = new Clock() {
			public Instant instant() {
				return maintenant[0];
			}

			public ZoneId getZone() {
				return ZoneOffset.UTC;
			}

			public Clock withZone(ZoneId zone) {
				return this;
			}
		};
		var l = new LimiteurParIp(horloge);
		var heure = Duration.ofHours(1);
		assertThat(l.autoriser("ip", "contact", 2, heure)).isTrue();
		maintenant[0] = maintenant[0].plusSeconds(1800);
		assertThat(l.autoriser("ip", "contact", 2, heure)).isTrue();
		assertThat(l.autoriser("ip", "contact", 2, heure)).isFalse();
		assertThat(l.autoriser("ip", "connexion", 2, heure)).isTrue();
		maintenant[0] = maintenant[0].plusSeconds(1801);
		assertThat(l.autoriser("ip", "contact", 2, heure)).isTrue();
		assertThat(l.autoriser("ip", "contact", 2, heure)).isFalse();
	}
}
