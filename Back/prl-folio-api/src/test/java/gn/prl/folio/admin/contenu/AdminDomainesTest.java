package gn.prl.folio.admin.contenu;

import static org.assertj.core.api.Assertions.assertThat;

import gn.prl.folio.admin.ClientAdmin;
import gn.prl.folio.admin.TestAdmin;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import tools.jackson.databind.ObjectMapper;

@TestAdmin
@SuppressWarnings("unchecked")
class AdminDomainesTest {

	@LocalServerPort
	int port;

	@Autowired
	ObjectMapper json;

	@Autowired
	JdbcTemplate jdbc;

	ClientAdmin admin;

	@BeforeEach
	void connexion() throws Exception {
		admin = ClientAdmin.connecte(port, json);
	}

	@AfterEach
	void republierTout() {
		jdbc.update("update projet set publie = true");
	}

	Map<String, Object> domaine(String id) throws Exception {
		return new HashMap<>(admin.<Map<String, Object>>lire("/api/admin/domaines/" + id));
	}

	@Test
	void listeAvecLesPreuvesNonPubliees() throws Exception {
		jdbc.update("update projet set publie = false where slug = 'aga'");
		List<Map<String, Object>> domaines = admin.lire("/api/admin/domaines");
		assertThat(domaines).extracting(d -> d.get("id")).containsExactly("reseau", "systemes", "devops-web", "supervision");
		assertThat(domaines.get(2)).containsOnlyKeys("id", "titre", "resume", "competences", "preuves", "en");
		assertThat((List<String>) domaines.get(2).get("preuves")).contains("aga");
		assertThat(domaine("devops-web")).isEqualTo(domaines.get(2));
	}

	@Test
	void modifierPuisRestaurer() throws Exception {
		var original = domaine("devops-web");
		var modifie = new HashMap<>(original);
		modifie.put("titre", "DevOps");
		modifie.put("competences", List.of(Map.of("texte", "Docker", "statut", "production"),
				Map.of("texte", "Kubernetes", "statut", "apprentissage")));
		var preuves = new ArrayList<>((List<String>) original.get("preuves"));
		preuves.add(preuves.removeFirst());
		modifie.put("preuves", preuves);
		try {
			assertThat(admin.<Map<String, Object>>lire(admin.envoyer("PUT", "/api/admin/domaines/devops-web", modifie),
					200)).isEqualTo(modifie);
			List<Map<String, Object>> publics = admin.lire("/api/public/domaines");
			assertThat(publics.get(2).get("titre")).isEqualTo("DevOps");
			assertThat(publics.get(2).get("preuves")).isEqualTo(preuves);
		}
		finally {
			assertThat(admin.envoyer("PUT", "/api/admin/domaines/devops-web", original).statusCode()).isEqualTo(200);
		}
		assertThat(domaine("devops-web")).isEqualTo(original);
	}

	@Test
	void preuveInconnue400() throws Exception {
		var d = domaine("reseau");
		d.put("preuves", List.of("aga", "inconnu"));
		Map<String, Map<String, String>> r = admin.lire(admin.envoyer("PUT", "/api/admin/domaines/reseau", d), 400);
		assertThat(r.get("erreurs")).containsOnlyKeys("preuves");
		d.put("preuves", List.of("aga", "aga"));
		r = admin.lire(admin.envoyer("PUT", "/api/admin/domaines/reseau", d), 400);
		assertThat(r.get("erreurs")).containsOnlyKeys("preuves");
	}

	@Test
	void champsInvalides400() throws Exception {
		var d = domaine("reseau");
		d.put("titre", "");
		d.put("competences", List.of(Map.of("texte", "Cisco", "statut", "lab"), Map.of("texte", " ", "statut", "production"),
				Map.of("texte", "VMware", "statut", "expert")));
		Map<String, Map<String, String>> r = admin.lire(admin.envoyer("PUT", "/api/admin/domaines/reseau", d), 400);
		assertThat(r.get("erreurs")).containsOnlyKeys("titre", "competences[1].texte", "competences[2].statut");
	}

	@Test
	void domaineInconnu404() throws Exception {
		assertThat(admin.get("/api/admin/domaines/autre").statusCode()).isEqualTo(404);
		assertThat(admin.envoyer("PUT", "/api/admin/domaines/autre", domaine("reseau")).statusCode()).isEqualTo(404);
	}
}
