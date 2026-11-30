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
import org.springframework.mock.web.MockHttpServletRequest;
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
		return envoyerXff(corps, ip + ", 10.0.0.1");
	}

	HttpResponse<String> envoyerXff(Map<String, Object> corps, String xff) throws Exception {
		try (var client = HttpClient.newHttpClient()) {
			var requete = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/contact"))
				.header("Content-Type", "application/json")
				.header("X-Forwarded-For", xff)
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

	/** Horloge que le test avance à la main. */
	static class HorlogeManuelle extends Clock {

		Instant maintenant = Instant.parse("2026-11-30T10:00:00Z");

		public Instant instant() {
			return maintenant;
		}

		public ZoneId getZone() {
			return ZoneOffset.UTC;
		}

		public Clock withZone(ZoneId zone) {
			return this;
		}

		void avancer(long secondes) {
			maintenant = maintenant.plusSeconds(secondes);
		}
	}

	@Test
	void fenetreGlissante() {
		var horloge = new HorlogeManuelle();
		var l = new LimiteurParIp(horloge);
		var heure = Duration.ofHours(1);
		assertThat(l.autoriser("ip", "contact", 2, heure)).isTrue();
		horloge.avancer(1800);
		assertThat(l.autoriser("ip", "contact", 2, heure)).isTrue();
		assertThat(l.autoriser("ip", "contact", 2, heure)).isFalse();
		assertThat(l.autoriser("ip", "connexion", 2, heure)).isTrue();
		horloge.avancer(1801);
		assertThat(l.autoriser("ip", "contact", 2, heure)).isTrue();
		assertThat(l.autoriser("ip", "contact", 2, heure)).isFalse();
	}

	@Test
	void tablePleineRefuseLesNouvellesClesPuisSePurge() {
		var horloge = new HorlogeManuelle();
		var l = new LimiteurParIp(horloge, 2);
		var heure = Duration.ofHours(1);
		assertThat(l.autoriser("a", "contact", 5, heure)).isTrue();
		horloge.avancer(30);
		assertThat(l.autoriser("b", "contact", 5, heure)).isTrue();
		// Table pleine : nouvelle clé refusée (balayage à t+30, rien d'expiré), clé connue toujours servie.
		assertThat(l.autoriser("c", "contact", 5, heure)).isFalse();
		assertThat(l.autoriser("b", "contact", 5, heure)).isTrue();
		// t+3605 : « a » (t+0) a expiré, « b » (t+30) non ; balayage permis → une place libérée.
		horloge.avancer(3575);
		assertThat(l.autoriser("c", "contact", 5, heure)).isTrue();
		// t+3635 : « b » a expiré, mais le dernier balayage date de 30 s → toujours plein.
		horloge.avancer(30);
		assertThat(l.autoriser("d", "contact", 5, heure)).isFalse();
		// t+3665 : nouveau balayage permis.
		horloge.avancer(30);
		assertThat(l.autoriser("d", "contact", 5, heure)).isTrue();
		assertThat(l.autoriser("e", "contact", 5, heure)).isFalse();
	}

	@Test
	void ipDeLaRequete() {
		var requete = new MockHttpServletRequest();
		requete.setRemoteAddr("192.0.2.9");
		assertThat(LimiteurParIp.ipDe(requete)).isEqualTo("192.0.2.9");
		requete.addHeader("X-Forwarded-For", ",");
		assertThat(LimiteurParIp.ipDe(requete)).isEqualTo("192.0.2.9");
		var vide = new MockHttpServletRequest();
		vide.setRemoteAddr("192.0.2.9");
		vide.addHeader("X-Forwarded-For", " , 203.0.113.7");
		assertThat(LimiteurParIp.ipDe(vide)).isEqualTo("192.0.2.9");
		var longue = new MockHttpServletRequest();
		longue.addHeader("X-Forwarded-For", " 203.0.113.8 , 10.0.0.1");
		assertThat(LimiteurParIp.ipDe(longue)).isEqualTo("203.0.113.8");
		longue = new MockHttpServletRequest();
		longue.addHeader("X-Forwarded-For", "x".repeat(500));
		assertThat(LimiteurParIp.ipDe(longue)).hasSize(45);
	}

	@Test
	void enTeteTransmisVideSansErreur() throws Exception {
		assertThat(envoyerXff(demande(), ",").statusCode()).isEqualTo(201);
		assertThat(messages()).isEqualTo(1);
	}
}
