package gn.prl.folio.admin.contenu;

import static org.assertj.core.api.Assertions.assertThat;

import gn.prl.folio.admin.ClientAdmin;
import gn.prl.folio.admin.TestAdmin;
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

/** Contenu anglais saisi dans l'admin, servi avec ?lang=en ; le français sert de repli. */
@TestAdmin
@SuppressWarnings("unchecked")
class VersionAnglaiseTest {

	@LocalServerPort
	int port;

	@Autowired
	ObjectMapper json;

	@Autowired
	JdbcTemplate jdbc;

	ClientAdmin admin;

	/** Traduction de départ du domaine « reseau », remise après chaque test. */
	String reseauEn;

	@BeforeEach
	void connexion() throws Exception {
		admin = ClientAdmin.connecte(port, json);
		reseauEn = jdbc.queryForObject("select en::text from domaine where id = 'reseau'", String.class);
	}

	@AfterEach
	void remettre() {
		jdbc.update("update domaine set en = ?::jsonb where id = 'reseau'", reseauEn);
		jdbc.update("update profil set cv_en_id = null");
	}

	@Test
	void domaineTraduitAvecRepliSurLeFrancais() throws Exception {
		Map<String, Object> d = new HashMap<>(admin.lire("/api/admin/domaines/reseau"));
		var francais = (List<Map<String, String>>) d.get("competences");
		// Titre traduit, résumé laissé vide, première compétence seulement.
		var en = new HashMap<String, Object>();
		en.put("titre", "  Networks & Telecom ");
		en.put("resume", " ");
		en.put("competences", List.of("MikroTik RouterOS v7: bridge, VLAN", "", ""));
		d.put("en", en);
		Map<String, Object> enregistre = admin.lire(admin.envoyer("PUT", "/api/admin/domaines/reseau", d), 200);
		// Normalisé : textes rognés, vides retirés (null), vides de fin de liste supprimés.
		assertThat((Map<String, Object>) enregistre.get("en")).containsEntry("titre", "Networks & Telecom")
			.containsEntry("resume", null)
			.containsEntry("competences", List.of("MikroTik RouterOS v7: bridge, VLAN"));

		List<Map<String, Object>> publics = admin.lire("/api/public/domaines?lang=en");
		var reseau = publics.getFirst();
		assertThat(reseau.get("titre")).isEqualTo("Networks & Telecom");
		assertThat(reseau.get("resume")).isEqualTo(d.get("resume"));
		var competences = (List<Map<String, String>>) reseau.get("competences");
		assertThat(competences.get(0)).containsEntry("texte", "MikroTik RouterOS v7: bridge, VLAN")
			.containsEntry("statut", francais.get(0).get("statut"));
		assertThat(competences.get(1).get("texte")).isEqualTo(francais.get(1).get("texte"));
		// Sans lang=en : français inchangé.
		List<Map<String, Object>> fr = admin.lire("/api/public/domaines");
		assertThat(fr.getFirst().get("titre")).isEqualTo(d.get("titre"));
	}

	/** V10 : tout le contenu de départ a sa traduction (un titre de parcours mal recopié la ferait manquer). */
	@Test
	void contenuDeDepartTraduitPartout() throws Exception {
		assertThat(jdbc.queryForObject("select count(*) from domaine where en is null", Integer.class)).isZero();
		assertThat(jdbc.queryForObject("select count(*) from projet where en is null", Integer.class)).isZero();
		assertThat(jdbc.queryForObject("select count(*) from etape_parcours where en is null", Integer.class)).isZero();
		Map<String, Object> profil = admin.lire("/api/public/profil?lang=en");
		assertThat(profil.get("titre")).isEqualTo("Systems and Network Administrator — DevOps focus");
		Map<String, Object> ansg = admin.lire("/api/public/projets/ansg?lang=en");
		assertThat((String) ansg.get("probleme")).startsWith("Scout membership cards");
		assertThat(((Map<String, Object>) ansg.get("architecture")).get("etapes")).asList().first()
			.isEqualTo("Visitor (HTTPS)");
		List<Map<String, Object>> parcours = admin.lire("/api/public/parcours?lang=en");
		assertThat(parcours).extracting(e -> (String) e.get("periode")).noneMatch(p -> p.matches(".*(juil|sept|Fév|Avr|janv|Depuis).*"));
	}

	@Test
	void cvAnglaisSinonCvFrancais() throws Exception {
		Map<String, Object> profil = admin.lire("/api/public/profil?lang=en");
		assertThat(profil).containsEntry("cv", "/api/cv").containsEntry("cvLangue", "fr");
		assertThat(admin.get("/api/cv/en").statusCode()).isEqualTo(404);

		Map<String, Object> r = admin.lire(admin.televerser("cv", "cv-en.pdf", "application/pdf", "%PDF-1.4 english".getBytes()), 201);
		assertThat(admin.envoyer("PUT", "/api/admin/cv", Map.of("fichierId", r.get("id"), "langue", "en")).statusCode())
			.isEqualTo(204);
		assertThat((Map<String, Object>) admin.lire("/api/public/profil?lang=en")).containsEntry("cv", "/api/cv/en")
			.containsEntry("cvLangue", "en");
		assertThat((Map<String, Object>) admin.lire("/api/public/profil")).containsEntry("cv", "/api/cv");
		var cv = admin.get("/api/cv/en");
		assertThat(cv.body()).isEqualTo("%PDF-1.4 english");
		assertThat(cv.headers().firstValue("Content-Disposition").orElseThrow()).contains("cv-pepe-raymond-lamah-en.pdf");
		// Le CV français n'a pas bougé.
		assertThat(admin.get("/api/cv").body()).isNotEqualTo("%PDF-1.4 english");
	}

	@Test
	void telephoneRefuseAussiEnAnglais() throws Exception {
		Map<String, Object> p = new HashMap<>(admin.lire("/api/admin/profil"));
		p.put("en", Map.of("accroche", "Call me on +224 600 00 00 00"));
		Map<String, Map<String, String>> r = admin.lire(admin.envoyer("PUT", "/api/admin/profil", p), 400);
		assertThat(r.get("erreurs")).containsOnlyKeys("en.accroche");
	}
}
