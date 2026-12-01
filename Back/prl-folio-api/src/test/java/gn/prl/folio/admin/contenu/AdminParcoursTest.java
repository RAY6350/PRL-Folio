package gn.prl.folio.admin.contenu;

import static org.assertj.core.api.Assertions.assertThat;

import gn.prl.folio.admin.ClientAdmin;
import gn.prl.folio.admin.TestAdmin;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;
import tools.jackson.databind.ObjectMapper;

@TestAdmin
@SuppressWarnings("unchecked")
class AdminParcoursTest {

	@LocalServerPort
	int port;

	@Autowired
	ObjectMapper json;

	ClientAdmin admin;

	@BeforeEach
	void connexion() throws Exception {
		admin = ClientAdmin.connecte(port, json);
	}

	static Map<String, Object> etape(String titre) {
		var e = new HashMap<String, Object>();
		e.put("categorie", "formation-complementaire");
		e.put("titre", titre);
		e.put("organisation", "Organisme de test");
		e.put("lieu", "Conakry");
		e.put("periode", "2026");
		e.put("points", List.of("Un point."));
		return e;
	}

	List<String> titresPublics() throws Exception {
		List<Map<String, Object>> publics = admin.lire("/api/public/parcours");
		return publics.stream().map(e -> (String) e.get("titre")).toList();
	}

	@Test
	void listeAvecIdEtOrdre() throws Exception {
		List<Map<String, Object>> etapes = admin.lire("/api/admin/parcours");
		assertThat(etapes).extracting(e -> e.get("titre")).containsExactlyElementsOf(titresPublics());
		assertThat(etapes.getFirst()).containsOnlyKeys("id", "categorie", "titre", "organisation", "lieu", "periode",
				"points", "ordre", "en");
	}

	@Test
	void creerModifierSupprimer() throws Exception {
		Map<String, Object> creee = admin.lire(admin.envoyer("POST", "/api/admin/parcours", etape("Étape de test")), 201);
		var id = creee.get("id");
		// Ajoutée en fin de catégorie, donc en dernier.
		assertThat(titresPublics().getLast()).isEqualTo("Étape de test");

		var modifiee = etape("Étape renommée");
		modifiee.put("ordre", 0);
		Map<String, Object> r = admin.lire(admin.envoyer("PUT", "/api/admin/parcours/" + id, modifiee), 200);
		assertThat(r.get("titre")).isEqualTo("Étape renommée");
		assertThat(r.get("ordre")).isEqualTo(0);
		assertThat(titresPublics()).contains("Étape renommée").doesNotContain("Étape de test");

		assertThat(admin.envoyer("DELETE", "/api/admin/parcours/" + id, null).statusCode()).isEqualTo(204);
		assertThat(titresPublics()).doesNotContain("Étape renommée");
		assertThat(admin.envoyer("DELETE", "/api/admin/parcours/" + id, null).statusCode()).isEqualTo(404);
		assertThat(admin.envoyer("PUT", "/api/admin/parcours/" + id, modifiee).statusCode()).isEqualTo(404);
	}

	@Test
	void champsInvalides400() throws Exception {
		var e = etape("");
		e.put("categorie", "loisir");
		Map<String, Map<String, String>> r = admin.lire(admin.envoyer("POST", "/api/admin/parcours", e), 400);
		assertThat(r.get("erreurs")).containsOnlyKeys("titre", "categorie");
	}
}
