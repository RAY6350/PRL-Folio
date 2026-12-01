package gn.prl.folio.admin.contenu;

import static org.assertj.core.api.Assertions.assertThat;

import gn.prl.folio.admin.ClientAdmin;
import gn.prl.folio.admin.TestAdmin;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;
import tools.jackson.databind.ObjectMapper;

@TestAdmin
@SuppressWarnings("unchecked")
class AdminProfilTest {

	@LocalServerPort
	int port;

	@Autowired
	ObjectMapper json;

	ClientAdmin admin;

	@BeforeEach
	void connexion() throws Exception {
		admin = ClientAdmin.connecte(port, json);
	}

	Map<String, Object> profil() throws Exception {
		return new HashMap<>(admin.<Map<String, Object>>lire("/api/admin/profil"));
	}

	Map<String, Map<String, String>> refus(Map<String, Object> corps) throws Exception {
		return admin.lire(admin.envoyer("PUT", "/api/admin/profil", corps), 400);
	}

	@Test
	void lireEtModifier() throws Exception {
		var original = profil();
		assertThat(original).containsOnlyKeys("nom", "titre", "accroche", "ville", "email", "linkedin", "photoId", "en");
		assertThat(original.get("nom")).isEqualTo("Pepe Raymond Lamah");
		var modifie = new HashMap<>(original);
		modifie.put("ville", "Kankan, Guinée");
		try {
			assertThat(admin.<Map<String, Object>>lire(admin.envoyer("PUT", "/api/admin/profil", modifie), 200))
				.isEqualTo(modifie);
			assertThat(admin.<Map<String, Object>>lire("/api/public/profil").get("ville")).isEqualTo("Kankan, Guinée");
		}
		finally {
			assertThat(admin.envoyer("PUT", "/api/admin/profil", original).statusCode()).isEqualTo(200);
		}
	}

	@Test
	void telephoneDansLeProfil400() throws Exception {
		var p = profil();
		p.put("accroche", "Joignable au +224 626 33 51 34 du lundi au vendredi.");
		assertThat(refus(p)).isEqualTo(Map.of("erreurs",
				Map.of("accroche", "Le profil public ne doit pas contenir de numéro de téléphone.")));
		p = profil();
		p.put("ville", "Conakry 626.33.51.34");
		assertThat(refus(p).get("erreurs")).containsOnlyKeys("ville");
	}

	@Test
	void photoObligatoire() throws Exception {
		var p = profil();
		p.put("photoId", null);
		assertThat(refus(p).get("erreurs")).containsOnlyKeys("photoId");
		p.put("photoId", UUID.randomUUID().toString());
		assertThat(refus(p).get("erreurs")).containsOnlyKeys("photoId");
		// Un PDF n'est pas une photo.
		var avant = profil();
		var pdf = ((Map<String, String>) admin.lire(admin.televerser("cv", "cv.pdf", "application/pdf",
				"%PDF-1.4 test".getBytes()), 201)).get("id");
		p.put("photoId", pdf);
		assertThat(refus(p).get("erreurs")).containsOnlyKeys("photoId");
		assertThat(profil()).isEqualTo(avant);
	}

	@Test
	void champsObligatoires() throws Exception {
		var p = profil();
		p.put("nom", " ");
		p.put("email", "pas-un-email");
		assertThat(refus(p).get("erreurs")).containsOnlyKeys("nom", "email");
	}
}
