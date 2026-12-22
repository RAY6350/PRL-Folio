package gn.prl.folio.contenu;

import static org.assertj.core.api.Assertions.assertThat;

import io.zonky.test.db.AutoConfigureEmbeddedDatabase;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.AfterEach;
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
class ContenuPublicTest {

	@LocalServerPort
	int port;

	@Autowired
	JdbcTemplate jdbc;

	@Autowired
	ObjectMapper json;

	@AfterEach
	void republierTout() {
		jdbc.update("update projet set publie = true");
	}

	HttpResponse<String> get(String chemin) throws Exception {
		try (var client = HttpClient.newHttpClient()) {
			return client.send(HttpRequest.newBuilder(URI.create("http://localhost:" + port + chemin)).build(),
					HttpResponse.BodyHandlers.ofString());
		}
	}

	<T> T lire(String chemin) throws Exception {
		var reponse = get(chemin);
		assertThat(reponse.statusCode()).isEqualTo(200);
		return (T) json.readValue(reponse.body(), Object.class);
	}

	List<String> slugsPublies() throws Exception {
		List<Map<String, Object>> projets = lire("/api/public/projets");
		return projets.stream().map(p -> (String) p.get("slug")).toList();
	}

	@Test
	void profilReprisDeLaV1() throws Exception {
		Map<String, Object> profil = lire("/api/public/profil");
		assertThat(profil.get("nom")).isEqualTo("Pepe Raymond Lamah");
		assertThat(profil.get("linkedin")).isEqualTo("https://www.linkedin.com/in/raymond-lamah");
		assertThat(profil.get("cv")).isEqualTo("/api/cv");
	}

	@Test
	void septProjetsDansLOrdre() throws Exception {
		assertThat(slugsPublies()).containsExactly("aga", "ansg", "gestion-rh", "prl-folio", "lab-active-directory",
				"lab-supervision-linux", "lab-mikrotik-cisco");
	}

	@Test
	void projetInconnuOuDepublie404() throws Exception {
		assertThat(get("/api/public/projets/inconnu").statusCode()).isEqualTo(404);
		assertThat(get("/api/public/projets/ansg").statusCode()).isEqualTo(200);
		jdbc.update("update projet set publie = false where slug = 'ansg'");
		assertThat(get("/api/public/projets/ansg").statusCode()).isEqualTo(404);
		assertThat(slugsPublies()).doesNotContain("ansg");
	}

	@Test
	void preuvesSansProjetDepublie() throws Exception {
		jdbc.update("update projet set publie = false where slug = 'aga'");
		List<Map<String, Object>> domaines = lire("/api/public/domaines");
		assertThat(domaines).hasSize(4);
		assertThat(domaines).allSatisfy(d -> assertThat((List<String>) d.get("preuves")).doesNotContain("aga"));
		assertThat((List<String>) domaines.get(2).get("preuves")).containsExactly("ansg", "gestion-rh", "prl-folio");
	}

	@Test
	@SuppressWarnings("unchecked")
	void quatreDomainesAvecLeStatutDeChaqueCompetence() throws Exception {
		List<Map<String, Object>> domaines = lire("/api/public/domaines");
		assertThat(domaines).extracting(d -> d.get("titre")).containsExactly("Réseaux & Télécom",
				"Systèmes & Virtualisation", "DevOps & CI/CD", "Supervision & Observabilité");
		var competences = domaines.stream().flatMap(d -> ((List<Map<String, String>>) d.get("competences")).stream()).toList();
		assertThat(competences).allSatisfy(c -> {
			assertThat(c).containsOnlyKeys("texte", "statut");
			assertThat(c.get("statut")).isIn("production", "lab", "apprentissage");
		});
		assertThat(competences).filteredOn(c -> c.get("texte").startsWith("Cisco IOS")).extracting(c -> c.get("statut"))
			.containsExactly("lab");
		// V19 : liste DevOps raccourcie, sans déploiement automatisé (pas en place) ; et pas de GitLab.
		assertThat((List<Map<String, String>>) domaines.get(2).get("competences")).extracting(c -> c.get("texte"))
			.containsExactly("Docker et Docker Compose", "nginx : reverse proxy, HTTPS (Let's Encrypt)",
					"GitHub Actions : tests, build et publication des images (GHCR)",
					"Mise en production sur VPS en une commande", "Sauvegardes et restaurations scriptées", "Git",
					"Python (scripts)");
		assertThat(competences).extracting(c -> c.get("texte")).noneMatch(t -> t.contains("GitLab"));
		// V16 : Grafana et Prometheus, en cours d'apprentissage seulement.
		assertThat(competences).filteredOn(c -> List.of("Grafana", "Prometheus").contains(c.get("texte")))
			.extracting(c -> c.get("statut")).containsExactly("apprentissage", "apprentissage");
		assertThat((List<String>) domaines.get(3).get("preuves")).containsExactly("lab-supervision-linux");
		// La supervision a quitté la carte Réseau.
		assertThat((List<Map<String, String>>) domaines.get(0).get("competences")).extracting(c -> c.get("texte"))
			.noneMatch(t -> t.startsWith("Supervision"));
	}

	@Test
	void aucunTelephoneDansLesReponses() throws Exception {
		var corps = new StringBuilder();
		for (var chemin : List.of("/api/public/profil", "/api/public/domaines", "/api/public/projets",
				"/api/public/projets/aga", "/api/public/parcours")) {
			var reponse = get(chemin);
			assertThat(reponse.statusCode()).isEqualTo(200);
			corps.append(reponse.body());
		}
		assertThat(corps.toString()).doesNotContainPattern("\\+224|626\\s?33");
	}

	/** V12 : contenu corrigé dans l'administration locale, reporté en production. */
	@Test
	@SuppressWarnings("unchecked")
	void contenuCorrigeReporte() throws Exception {
		List<Map<String, Object>> parcours = lire("/api/public/parcours");
		var orange = parcours.stream().filter(e -> "Orange Guinée".equals(e.get("organisation"))).findFirst().orElseThrow();
		assertThat(orange).containsEntry("categorie", "experience").containsEntry("periode", "Juil. – sept. 2024");
		// Expériences dans l'ordre voulu : Leadernet, Orange, puis les deux stages.
		assertThat(parcours.stream().filter(e -> "experience".equals(e.get("categorie"))).map(e -> e.get("organisation")))
			.containsExactly("Leadernet Service", "Orange Guinée", "Chaaben Group Technology", "Unité de recherche URAPOP");
		assertThat(parcours).extracting(e -> e.get("periode")).contains("Fév. – sept. 2023", "Fév. – juin 2020");
		List<Map<String, Object>> en = lire("/api/public/parcours?lang=en");
		assertThat(en).extracting(e -> e.get("periode")).contains("Jul. – Sep. 2024", "Feb. – Sep. 2023", "Feb. – Jun. 2020");

		List<Map<String, Object>> domaines = lire("/api/public/domaines");
		var supervision = domaines.stream().filter(d -> "supervision".equals(d.get("id"))).findFirst().orElseThrow();
		assertThat(((List<Map<String, String>>) supervision.get("competences")).stream().map(c -> c.get("texte")))
			.containsExactly("LibreNMS", "Zabbix", "Monitoror", "Nagios", "Kaaptivate",
					"Suivi des alertes et des performances", "Supervision de serveurs Ubuntu", "Grafana", "Prometheus");
		Map<String, Object> lab = lire("/api/public/projets/lab-mikrotik-cisco?lang=en");
		assertThat(lab.get("nom")).isEqualTo("MikroTik and Cisco Labs");
	}

	@Test
	void mikrotikEnFormationComplementaireAvecPreparation() throws Exception {
		List<Map<String, Object>> parcours = lire("/api/public/parcours");
		var mtcna = parcours.stream().filter(e -> ((String) e.get("titre")).contains("MTCNA")).findFirst().orElseThrow();
		assertThat(mtcna.get("categorie")).isEqualTo("formation-complementaire");
		assertThat((String) mtcna.get("titre")).contains("préparation");
		assertThat(parcours.stream().map(e -> e.get("categorie")).distinct().toList())
			.containsExactly("experience", "formation", "formation-complementaire");
		assertThat(parcours.getFirst().get("organisation")).isEqualTo("Leadernet Service");
	}

	@Test
	void formeIdentiqueAuxTypesDeLaV1() throws Exception {
		Map<String, Object> profil = lire("/api/public/profil");
		assertThat(profil).containsOnlyKeys("nom", "titre", "accroche", "ville", "email", "linkedin", "cv", "cvLangue", "photo");
		assertThat(profil.get("accroche")).isEqualTo("Administrateur Systèmes et Réseaux, spécialisé dans l'exploitation "
				+ "d'infrastructures télécoms, l'administration Linux et Windows Server et la supervision réseau. "
				+ "Je développe également mes compétences en automatisation, conteneurisation et déploiement "
				+ "d'applications dans une démarche DevOps.");
		assertThat(profil.get("photo")).isEqualTo(Map.of("src", "/api/fichiers/00000000-0000-4000-8000-000000000001",
				"alt", "Portrait de Pepe Raymond Lamah", "largeur", 480, "hauteur", 480));

		Map<String, Object> aga = lire("/api/public/projets/aga");
		assertThat(aga).containsOnlyKeys("slug", "nom", "type", "statut", "resume", "probleme", "contexte",
				"fonctionnalites", "realisations", "exploitation", "stack", "extraits", "lien", "captures", "architecture");
		assertThat(aga.get("type")).isEqualTo("production");
		assertThat(aga.get("statut")).isEqualTo("en-ligne");
		assertThat((String) aga.get("probleme")).startsWith("Une auto-école");
		assertThat((List<String>) aga.get("fonctionnalites")).hasSize(9).contains("Espace candidat en ligne.");
		assertThat((List<?>) aga.get("extraits")).isEmpty();
		Map<String, Object> rh = lire("/api/public/projets/gestion-rh");
		assertThat(rh.get("statut")).isEqualTo("interne");
		assertThat((List<String>) rh.get("fonctionnalites")).contains("Présences et congés.");
		assertThat((List<String>) rh.get("realisations")).contains("Suivi de la présence et des congés.");
		assertThat(aga.get("contexte")).isEqualTo("AGA est une plateforme d'auto-école en ligne sur aga-plus.com. "
				+ "Elle tourne sur un VPS Contabo partagé avec d'autres sites : chaque mise à jour doit se faire sans les couper.");
		assertThat(aga.get("lien")).isEqualTo("https://aga-plus.com");
		assertThat((List<String>) aga.get("stack")).containsExactly("Angular", "Spring Boot", "PostgreSQL 16",
				"Docker Compose", "nginx", "Let's Encrypt", "rclone");
		assertThat(aga.get("architecture")).isEqualTo(Map.of("etapes", List.of("Visiteur (HTTPS)",
				"nginx de scout-card (TLS, reverse proxy)",
				"pile Docker agaplus-prod : web nginx → API Spring Boot → PostgreSQL"),
				"note", "sauvegarde nocturne + copie chiffrée hors serveur (rclone)"));
		var capture = ((List<Map<String, Object>>) aga.get("captures")).getFirst();
		assertThat(capture.get("src")).isEqualTo("/api/fichiers/00000000-0000-4000-8000-000000000003");
		assertThat((String) capture.get("alt")).startsWith("Page d'accueil d'AGA : menu Accueil")
			.endsWith("boutons « Découvrir nos formations » et « Rejoindre AGA ».");
		assertThat(capture).containsEntry("largeur", 1440).containsEntry("hauteur", 900);

		Map<String, Object> ansg = lire("/api/public/projets/ansg");
		assertThat((Map<String, Object>) ansg.get("architecture")).containsOnlyKeys("etapes");
		assertThat((String) ansg.get("probleme")).contains("Canva").contains("des centaines de membres").doesNotContain("500");
		assertThat((List<String>) ansg.get("fonctionnalites")).element(1).asString().startsWith("Carte de membre générée");

		assertThat(rh).containsKey("lien").doesNotContainKey("architecture");
		assertThat(rh.get("lien")).isNull();
		assertThat((List<?>) rh.get("captures")).isEmpty();
		assertThat((List<?>) rh.get("exploitation")).isEmpty();
	}
}
