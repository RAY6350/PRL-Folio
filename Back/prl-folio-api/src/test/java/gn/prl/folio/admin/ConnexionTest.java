package gn.prl.folio.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.atMost;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.verify;

import io.zonky.test.db.AutoConfigureEmbeddedDatabase;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureEmbeddedDatabase
@ActiveProfiles("test")
class ConnexionTest {

	static final String EMAIL = "admin@exemple.gn";

	static final String MDP = "mot-de-passe-de-test-assez-long";

	@LocalServerPort
	int port;

	@Autowired
	ObjectMapper json;

	@Autowired
	AdminRepository admins;

	/** Espion : compte les contrôles de mot de passe réellement faits. */
	@MockitoSpyBean
	PasswordEncoder encodeur;

	/** Pas de gestionnaire de cookies : les tests posent l'en-tête Cookie à la main. */
	HttpResponse<String> envoyer(String methode, String chemin, Object corps, String ip, Map<String, String> entetes)
			throws Exception {
		try (var client = HttpClient.newHttpClient()) {
			var requete = HttpRequest.newBuilder(URI.create("http://localhost:" + port + chemin))
				.header("Content-Type", "application/json")
				.header("X-Forwarded-For", ip)
				.method(methode, corps == null ? HttpRequest.BodyPublishers.noBody()
						: HttpRequest.BodyPublishers.ofString(json.writeValueAsString(corps)));
			entetes.forEach(requete::header);
			return client.send(requete.build(), HttpResponse.BodyHandlers.ofString());
		}
	}

	HttpResponse<String> connexion(String email, String mdp, String ip, Map<String, String> entetes)
			throws Exception {
		return envoyer("POST", "/api/admin/connexion", Map.of("email", email, "motDePasse", mdp), ip, entetes);
	}

	HttpResponse<String> connexion(String email, String mdp, String ip) throws Exception {
		return connexion(email, mdp, ip, Map.of());
	}

	static List<String> setCookies(HttpResponse<?> r) {
		return r.headers().allValues("Set-Cookie");
	}

	/** Valeur du cookie « nom » posé par la réponse, ou null. */
	static String cookie(HttpResponse<?> r, String nom) {
		return setCookies(r).stream()
			.filter(c -> c.startsWith(nom + "="))
			.map(c -> c.substring(nom.length() + 1).split(";", 2)[0])
			.findFirst()
			.orElse(null);
	}

	@Test
	void connexionPuisMoi() throws Exception {
		var r = connexion(EMAIL, MDP, "198.51.100.1");
		assertThat(r.statusCode()).isEqualTo(204);
		var session = cookie(r, "JSESSIONID");
		assertThat(session).isNotBlank();

		var moi = envoyer("GET", "/api/admin/moi", null, "198.51.100.1", Map.of("Cookie", "JSESSIONID=" + session));
		assertThat(moi.statusCode()).isEqualTo(200);
		assertThat(json.readValue(moi.body(), Map.class)).isEqualTo(Map.of("email", EMAIL));
		assertThat(cookie(moi, "XSRF-TOKEN")).isNotBlank();
	}

	@Test
	void nouvelleConnexionChangeLIdentifiantDeSession() throws Exception {
		var premiere = cookie(connexion(EMAIL, MDP, "198.51.100.2"), "JSESSIONID");
		var r = connexion(EMAIL, MDP, "198.51.100.2", Map.of("Cookie", "JSESSIONID=" + premiere));
		assertThat(r.statusCode()).isEqualTo(204);
		assertThat(cookie(r, "JSESSIONID")).isNotBlank().isNotEqualTo(premiere);
	}

	@Test
	void mauvaisMotDePasse401() throws Exception {
		var r = connexion(EMAIL, "mauvais-mot-de-passe", "198.51.100.3");
		assertThat(r.statusCode()).isEqualTo(401);
		assertThat(cookie(r, "JSESSIONID")).isNull();
		assertThat(connexion("inconnu@exemple.gn", MDP, "198.51.100.3").statusCode()).isEqualTo(401);
		var vide = new HashMap<String, Object>();
		vide.put("email", null);
		assertThat(envoyer("POST", "/api/admin/connexion", vide, "198.51.100.3", Map.of()).statusCode())
			.isEqualTo(401);
		assertThat(connexion(EMAIL, "x".repeat(200), "198.51.100.3").statusCode()).isEqualTo(401);
	}

	@Test
	void sixiemeEchec429() throws Exception {
		for (int i = 0; i < 5; i++) {
			assertThat(connexion(EMAIL, "mauvais", "198.51.100.4").statusCode()).isEqualTo(401);
		}
		var r = connexion(EMAIL, MDP, "198.51.100.4");
		assertThat(r.statusCode()).isEqualTo(429);
		assertThat(cookie(r, "JSESSIONID")).isNull();
		assertThat(connexion(EMAIL, MDP, "198.51.100.5").statusCode()).isEqualTo(204);
	}

	@Test
	void lesSuccesNeComptentPas() throws Exception {
		for (int i = 0; i < 6; i++) {
			assertThat(connexion(EMAIL, MDP, "198.51.100.6").statusCode()).isEqualTo(204);
		}
	}

	@Test
	void unSuccesRendSaPlace() throws Exception {
		for (int i = 0; i < 4; i++) {
			assertThat(connexion(EMAIL, "mauvais", "198.51.100.12").statusCode()).isEqualTo(401);
		}
		assertThat(connexion(EMAIL, MDP, "198.51.100.12").statusCode()).isEqualTo(204);
		assertThat(connexion(EMAIL, "mauvais", "198.51.100.12").statusCode()).isEqualTo(401);
		assertThat(connexion(EMAIL, MDP, "198.51.100.12").statusCode()).isEqualTo(429);
	}

	@Test
	void essaisParallelesPlafonnes() throws Exception {
		int n = 20;
		clearInvocations(encodeur);
		var depart = new CountDownLatch(1);
		var pool = Executors.newFixedThreadPool(n);
		try {
			var resultats = new ArrayList<Future<Integer>>();
			for (int i = 0; i < n; i++) {
				resultats.add(pool.submit(() -> {
					// Client et requête prêts avant le départ, pour que les essais se chevauchent vraiment.
					try (var client = HttpClient.newHttpClient()) {
						var requete = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/admin/connexion"))
							.header("Content-Type", "application/json")
							.header("X-Forwarded-For", "198.51.100.13")
							.POST(HttpRequest.BodyPublishers.ofString(
									json.writeValueAsString(Map.of("email", EMAIL, "motDePasse", "mauvais"))))
							.build();
						depart.await();
						return client.send(requete, HttpResponse.BodyHandlers.ofString()).statusCode();
					}
				}));
			}
			depart.countDown();
			var statuts = new ArrayList<Integer>();
			for (var r : resultats) {
				statuts.add(r.get(60, TimeUnit.SECONDS));
			}
			assertThat(statuts).containsOnly(401, 429);
			assertThat(statuts.stream().filter(s -> s == 401).count()).isLessThanOrEqualTo(5);
			// Au plus 5 mots de passe vérifiés : les autres essais sont refusés avant BCrypt.
			verify(encodeur, atMost(5)).matches(any(), any());
		}
		finally {
			pool.shutdownNow();
		}
		assertThat(connexion(EMAIL, MDP, "198.51.100.13").statusCode()).isEqualTo(429);
	}

	@Test
	void floodDuContactNeBloquePasLaConnexion() throws Exception {
		var contact = Map.of("nom", "Awa Camara", "email", "awa@exemple.gn", "message",
				"Bonjour, je souhaite échanger sur un poste d'administrateur systèmes.", "ouvertDepuisMs", 15000);
		int dernier = 0;
		for (int i = 0; i < 6; i++) {
			dernier = envoyer("POST", "/api/contact", contact, "198.51.100.7", Map.of()).statusCode();
		}
		assertThat(dernier).isEqualTo(429);
		assertThat(connexion(EMAIL, MDP, "198.51.100.7").statusCode()).isEqualTo(204);
	}

	@Test
	void adminSansSession401() throws Exception {
		var r = envoyer("GET", "/api/admin/moi", null, "198.51.100.8", Map.of());
		assertThat(r.statusCode()).isEqualTo(401);
		assertThat(r.headers().firstValue("Content-Type")).hasValueSatisfying(t -> assertThat(t).contains("json"));
		assertThat(r.headers().firstValue("WWW-Authenticate")).isEmpty();
		// Ni session créée (cache de requête désactivé), mais le jeton CSRF est posé.
		assertThat(cookie(r, "JSESSIONID")).isNull();
		assertThat(cookie(r, "XSRF-TOKEN")).isNotBlank();
		// Les statistiques ne posent aucun cookie, pas même le jeton CSRF.
		assertThat(setCookies(envoyer("POST", "/api/stats/vue", Map.of("chemin", "/"), "198.51.100.8", Map.of())))
			.isEmpty();
		assertThat(setCookies(envoyer("GET", "/api/public/profil", null, "198.51.100.8", Map.of()))).isEmpty();
	}

	@Test
	void mutationAnonymeRefuseeMemeAvecCsrf() throws Exception {
		var xsrf = cookie(envoyer("GET", "/api/admin/moi", null, "198.51.100.9", Map.of()), "XSRF-TOKEN");
		var entetes = Map.of("Cookie", "XSRF-TOKEN=" + xsrf, "X-XSRF-TOKEN", xsrf);
		var r = envoyer("PUT", "/api/public/profil", Map.of("nom", "x"), "198.51.100.9", entetes);
		assertThat(r.statusCode()).isEqualTo(401);
		assertThat(cookie(r, "JSESSIONID")).isNull();
		assertThat(envoyer("POST", "/api/stats/autre", Map.of(), "198.51.100.9", entetes).statusCode())
			.isEqualTo(401);
		assertThat(envoyer("POST", "/api/admin/deconnexion", null, "198.51.100.9", entetes).statusCode())
			.isEqualTo(204);
	}

	@Test
	void mutationSansCsrf403() throws Exception {
		var session = cookie(connexion(EMAIL, MDP, "198.51.100.10"), "JSESSIONID");
		var r = envoyer("POST", "/api/admin/deconnexion", null, "198.51.100.10",
				Map.of("Cookie", "JSESSIONID=" + session));
		assertThat(r.statusCode()).isEqualTo(403);
		assertThat(r.headers().firstValue("Content-Type")).hasValueSatisfying(t -> assertThat(t).contains("json"));

		var xsrf = cookie(envoyer("GET", "/api/admin/moi", null, "198.51.100.10",
				Map.of("Cookie", "JSESSIONID=" + session)), "XSRF-TOKEN");
		var sortie = envoyer("POST", "/api/admin/deconnexion", null, "198.51.100.10",
				Map.of("Cookie", "JSESSIONID=" + session + "; XSRF-TOKEN=" + xsrf, "X-XSRF-TOKEN", xsrf));
		assertThat(sortie.statusCode()).isEqualTo(204);
		assertThat(envoyer("GET", "/api/admin/moi", null, "198.51.100.10", Map.of("Cookie", "JSESSIONID=" + session))
			.statusCode()).isEqualTo(401);
	}

	@Test
	void cookieDeSessionSecurise() throws Exception {
		var r = connexion(EMAIL, MDP, "198.51.100.11");
		var session = setCookies(r).stream().filter(c -> c.startsWith("JSESSIONID=")).findFirst().orElseThrow();
		assertThat(session).contains("HttpOnly").contains("SameSite=Strict").contains("Secure");
	}

	@Test
	void motDePasseCourtRefuseAuDemarrage() throws Exception {
		admins.deleteAll();
		try {
			assertThatThrownBy(() -> new AmorceAdmin(admins, encodeur, EMAIL, "court").run(null))
				.isInstanceOf(IllegalStateException.class)
				.hasMessageNotContaining("court");
			assertThatThrownBy(() -> new AmorceAdmin(admins, encodeur, " ", MDP).run(null))
				.isInstanceOf(IllegalStateException.class);
			assertThat(admins.count()).isZero();
		}
		finally {
			new AmorceAdmin(admins, encodeur, EMAIL, MDP).run(null);
		}
		// Un admin existe déjà : les variables peuvent avoir disparu.
		new AmorceAdmin(admins, encodeur, "", "").run(null);
		assertThat(admins.count()).isEqualTo(1);
	}
}
