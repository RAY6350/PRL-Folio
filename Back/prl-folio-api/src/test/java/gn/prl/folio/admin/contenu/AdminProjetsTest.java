package gn.prl.folio.admin.contenu;

import static org.assertj.core.api.Assertions.assertThat;

import gn.prl.folio.admin.ClientAdmin;
import gn.prl.folio.admin.TestAdmin;
import gn.prl.folio.fichiers.StockageFichiers;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import tools.jackson.databind.ObjectMapper;

@TestAdmin
@SuppressWarnings("unchecked")
class AdminProjetsTest {

	static final String CAPTURE_AGA = "00000000-0000-4000-8000-000000000003";

	@LocalServerPort
	int port;

	@Autowired
	ObjectMapper json;

	@Autowired
	JdbcTemplate jdbc;

	@Autowired
	StockageFichiers stockage;

	ClientAdmin admin;

	@BeforeEach
	void connexion() throws Exception {
		admin = ClientAdmin.connecte(port, json);
	}

	@AfterEach
	void nettoyer() {
		jdbc.update("delete from preuve where projet_id in (select id from projet where slug like 'test-%')");
		jdbc.update("delete from projet where slug like 'test-%'");
	}

	static Map<String, Object> projet(String slug) {
		var p = new HashMap<String, Object>();
		p.put("slug", slug);
		p.put("nom", "Lab de test");
		p.put("type", "lab");
		p.put("resume", "Un lab monté pour les tests.");
		p.put("contexte", "Contexte du lab.");
		p.put("realisations", List.of("Une réalisation."));
		p.put("exploitation", List.of());
		p.put("stack", List.of("Linux"));
		p.put("lien", null);
		p.put("architecture", null);
		p.put("publie", true);
		p.put("captures", List.of());
		return p;
	}

	static Map<String, Object> capture(Object fichierId, String alt, int ordre) {
		var c = new HashMap<String, Object>();
		c.put("fichierId", fichierId);
		c.put("alt", alt);
		c.put("ordre", ordre);
		return c;
	}

	Map<String, Object> creer(Map<String, Object> p) throws Exception {
		return admin.lire(admin.envoyer("POST", "/api/admin/projets", p), 201);
	}

	int statutPublic(String slug) throws Exception {
		return admin.get("/api/public/projets/" + slug).statusCode();
	}

	boolean fichierExiste(Object id) {
		return jdbc.queryForObject("select count(*) from fichier where id = ?::uuid", Integer.class, id) > 0;
	}

	@Test
	void listeCompleteAvecIdOrdreEtPublie() throws Exception {
		jdbc.update("update projet set publie = false where slug = 'ansg'");
		try {
			List<Map<String, Object>> projets = admin.lire("/api/admin/projets");
			assertThat(projets).extracting(p -> p.get("slug")).startsWith("aga", "ansg", "gestion-rh");
			var ansg = projets.get(1);
			assertThat(ansg).containsKeys("id", "ordre", "publie", "slug", "nom", "type", "statut", "resume",
					"probleme", "contexte", "fonctionnalites", "realisations", "exploitation", "stack", "extraits", "lien",
					"architecture", "captures");
			assertThat(ansg.get("publie")).isEqualTo(false);
			var capture = ((List<Map<String, Object>>) projets.getFirst().get("captures")).getFirst();
			assertThat(capture).containsEntry("fichierId", CAPTURE_AGA)
				.containsEntry("ordre", 0)
				.containsEntry("src", "/api/fichiers/" + CAPTURE_AGA)
				.containsEntry("largeur", 1440)
				.containsEntry("hauteur", 900);
		}
		finally {
			jdbc.update("update projet set publie = true");
		}
	}

	@Test
	void creerModifierSupprimer() throws Exception {
		var p = projet("test-creation");
		p.put("architecture", Map.of("etapes", List.of("Visiteur", "nginx"), "note", "note du schéma"));
		p.put("captures", List.of(capture(CAPTURE_AGA, "Capture d'AGA reprise.", 0)));
		p.put("statut", "en-developpement");
		p.put("probleme", "  Un problème.  ");
		p.put("fonctionnalites", List.of(" Une fonctionnalité. "));
		p.put("extraits", List.of(Map.of("titre", " Interface ", "code", "/interface print\n")));
		var dernier = jdbc.queryForObject("select max(ordre) from projet", Integer.class);
		var cree = creer(p);
		assertThat(cree.get("id")).isNotNull();
		assertThat(cree.get("ordre")).isEqualTo(dernier + 1);
		assertThat(cree.get("publie")).isEqualTo(true);
		assertThat(statutPublic("test-creation")).isEqualTo(200);
		Map<String, Object> publie = admin.lire("/api/public/projets/test-creation");
		assertThat(publie.get("architecture")).isEqualTo(Map.of("etapes", List.of("Visiteur", "nginx"),
				"note", "note du schéma"));
		assertThat((List<?>) publie.get("captures")).hasSize(1);
		assertThat(publie).containsEntry("statut", "en-developpement").containsEntry("probleme", "Un problème.")
			.containsEntry("fonctionnalites", List.of("Une fonctionnalité."))
			.containsEntry("extraits", List.of(Map.of("titre", "Interface", "code", "/interface print")));

		p.put("nom", "Lab renommé");
		p.put("slug", "test-renomme");
		Map<String, Object> modifie = admin.lire(admin.envoyer("PUT", "/api/admin/projets/" + cree.get("id"), p), 200);
		assertThat(modifie.get("nom")).isEqualTo("Lab renommé");
		assertThat(statutPublic("test-creation")).isEqualTo(404);
		assertThat(statutPublic("test-renomme")).isEqualTo(200);

		assertThat(admin.envoyer("DELETE", "/api/admin/projets/" + cree.get("id"), null).statusCode()).isEqualTo(204);
		assertThat(statutPublic("test-renomme")).isEqualTo(404);
		// La capture d'AGA reste utilisée par AGA : ni la ligne ni le fichier ne disparaissent.
		assertThat(fichierExiste(CAPTURE_AGA)).isTrue();
		assertThat(admin.get("/api/fichiers/" + CAPTURE_AGA).statusCode()).isEqualTo(200);
		assertThat(admin.envoyer("DELETE", "/api/admin/projets/" + cree.get("id"), null).statusCode()).isEqualTo(404);
		assertThat(admin.envoyer("PUT", "/api/admin/projets/" + cree.get("id"), p).statusCode()).isEqualTo(404);
	}

	@Test
	void depublierCacheDuPublic() throws Exception {
		var p = projet("test-depublie");
		var id = creer(p).get("id");
		assertThat(statutPublic("test-depublie")).isEqualTo(200);
		p.put("publie", false);
		assertThat(admin.envoyer("PUT", "/api/admin/projets/" + id, p).statusCode()).isEqualTo(200);
		assertThat(statutPublic("test-depublie")).isEqualTo(404);
		List<Map<String, Object>> publics = admin.lire("/api/public/projets");
		assertThat(publics).extracting(x -> x.get("slug")).doesNotContain("test-depublie");
	}

	@Test
	void captureSansAlt400() throws Exception {
		var p = projet("test-sans-alt");
		p.put("captures", List.of(capture(CAPTURE_AGA, "", 0)));
		Map<String, Map<String, String>> r = admin.lire(admin.envoyer("POST", "/api/admin/projets", p), 400);
		assertThat(r.get("erreurs")).containsOnlyKeys("captures[0].alt");
		p.put("captures", List.of(capture(UUID.randomUUID(), "Image inconnue.", 0)));
		r = admin.lire(admin.envoyer("POST", "/api/admin/projets", p), 400);
		assertThat(r.get("erreurs")).containsOnlyKeys("captures");
		assertThat(statutPublic("test-sans-alt")).isEqualTo(404);
	}

	@Test
	void slugEnDouble409() throws Exception {
		Map<String, Map<String, String>> r = admin.lire(admin.envoyer("POST", "/api/admin/projets", projet("aga")),
				409);
		assertThat(r).isEqualTo(Map.of("erreurs", Map.of("slug", "Ce slug est déjà utilisé.")));
		var id = creer(projet("test-double")).get("id");
		assertThat(admin.envoyer("PUT", "/api/admin/projets/" + id, projet("ansg")).statusCode()).isEqualTo(409);
		// Garder son propre slug n'est pas un doublon.
		assertThat(admin.envoyer("PUT", "/api/admin/projets/" + id, projet("test-double")).statusCode())
			.isEqualTo(200);
	}

	@Test
	void champsInvalides400() throws Exception {
		var p = projet("Lab Test");
		p.put("type", "autre");
		p.put("lien", "javascript:alert(1)");
		p.put("realisations", List.of(""));
		p.put("statut", "termine");
		p.put("extraits", List.of(Map.of("titre", "Sans code", "code", " ")));
		Map<String, Map<String, String>> r = admin.lire(admin.envoyer("POST", "/api/admin/projets", p), 400);
		assertThat(r.get("erreurs")).containsOnlyKeys("slug", "type", "statut", "lien", "realisations[0]",
				"extraits[0].code");
	}

	@Test
	void supprimerRetireLesPreuvesEtRenumerote() throws Exception {
		var id = creer(projet("test-preuve")).get("id");
		Map<String, Object> reseau = admin.lire("/api/admin/domaines/reseau");
		var originales = (List<String>) reseau.get("preuves");
		var avecTest = new ArrayList<>(originales);
		avecTest.add(1, "test-preuve");
		var modifie = new HashMap<>(reseau);
		modifie.put("preuves", avecTest);
		assertThat(admin.envoyer("PUT", "/api/admin/domaines/reseau", modifie).statusCode()).isEqualTo(200);

		assertThat(admin.envoyer("DELETE", "/api/admin/projets/" + id, null).statusCode()).isEqualTo(204);
		var lignes = jdbc.queryForList("""
				select pr.ordre, p.slug from preuve pr join projet p on p.id = pr.projet_id
				where pr.domaine_id = 'reseau' order by pr.ordre""");
		assertThat(lignes).extracting(l -> l.get("slug")).containsExactlyElementsOf(originales);
		assertThat(lignes).extracting(l -> l.get("ordre"))
			.containsExactlyElementsOf(java.util.stream.IntStream.range(0, originales.size()).boxed().toList());
	}

	@Test
	void capturesOrphelinesSupprimees() throws Exception {
		var a = stockage.enregistrer(new byte[] { 1 }, "a.png", "image/png", 1, 1).getId();
		var b = stockage.enregistrer(new byte[] { 2 }, "b.png", "image/png", 1, 1).getId();
		var cheminA = stockage.lire(a).orElseThrow().chemin();
		var cheminB = stockage.lire(b).orElseThrow().chemin();
		var p = projet("test-captures");
		p.put("captures", List.of(capture(b, "Seconde.", 1), capture(a, "Première.", 0)));
		var cree = creer(p);
		assertThat((List<Map<String, Object>>) cree.get("captures")).extracting(c -> c.get("alt"))
			.containsExactly("Première.", "Seconde.");

		// Retirer une capture : son fichier, plus référencé, disparaît (ligne et disque).
		p.put("captures", List.of(capture(b, "Seconde.", 0)));
		assertThat(admin.envoyer("PUT", "/api/admin/projets/" + cree.get("id"), p).statusCode()).isEqualTo(200);
		assertThat(fichierExiste(a)).isFalse();
		assertThat(cheminA).doesNotExist();
		assertThat(fichierExiste(b)).isTrue();

		// Supprimer le projet : idem pour les captures restantes.
		assertThat(admin.envoyer("DELETE", "/api/admin/projets/" + cree.get("id"), null).statusCode()).isEqualTo(204);
		assertThat(fichierExiste(b)).isFalse();
		assertThat(cheminB).doesNotExist();
	}

	@Test
	void reordonner() throws Exception {
		List<Map<String, Object>> projets = admin.lire("/api/admin/projets");
		var ids = new ArrayList<>(projets.stream().map(p -> p.get("id")).toList());
		var slugs = projets.stream().map(p -> p.get("slug")).toList();
		try {
			assertThat(admin.envoyer("PUT", "/api/admin/projets/ordre", ids.reversed()).statusCode()).isEqualTo(204);
			List<Map<String, Object>> publics = admin.lire("/api/public/projets");
			assertThat(publics).extracting(p -> p.get("slug")).containsExactlyElementsOf(slugs.reversed());
		}
		finally {
			assertThat(admin.envoyer("PUT", "/api/admin/projets/ordre", ids).statusCode()).isEqualTo(204);
		}
		assertThat(admin.envoyer("PUT", "/api/admin/projets/ordre", ids.subList(1, ids.size())).statusCode())
			.isEqualTo(400);
		var double_ = new ArrayList<>(ids);
		double_.set(0, ids.get(1));
		assertThat(admin.envoyer("PUT", "/api/admin/projets/ordre", double_).statusCode()).isEqualTo(400);
	}
}
