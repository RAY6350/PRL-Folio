package gn.prl.folio.admin;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;
import tools.jackson.databind.ObjectMapper;

@TestAdmin
class AdminSessionTest {

	@LocalServerPort
	int port;

	@Autowired
	ObjectMapper json;

	@Test
	void toutExigeUneSession() throws Exception {
		var anonyme = ClientAdmin.anonyme(port, json);
		var routes = List.of("GET /api/admin/profil", "PUT /api/admin/profil", "GET /api/admin/domaines",
				"GET /api/admin/domaines/reseau", "PUT /api/admin/domaines/reseau", "GET /api/admin/projets",
				"POST /api/admin/projets", "PUT /api/admin/projets/1", "DELETE /api/admin/projets/1",
				"PUT /api/admin/projets/ordre", "GET /api/admin/parcours", "POST /api/admin/parcours",
				"PUT /api/admin/parcours/1", "DELETE /api/admin/parcours/1", "PUT /api/admin/cv",
				"GET /api/admin/messages", "PUT /api/admin/messages/1/lu", "DELETE /api/admin/messages/1",
				"GET /api/admin/stats");
		for (var route : routes) {
			var morceaux = route.split(" ");
			assertThat(anonyme.envoyer(morceaux[0], morceaux[1], morceaux[0].equals("GET") ? null : Map.of())
				.statusCode()).as(route).isEqualTo(401);
		}
		assertThat(anonyme.televerser("image", "a.png", "image/png", new byte[] { 1 }).statusCode()).isEqualTo(401);
	}
}
