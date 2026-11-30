package gn.prl.folio.admin.messages;

import static org.assertj.core.api.Assertions.assertThat;

import gn.prl.folio.admin.ClientAdmin;
import gn.prl.folio.admin.TestAdmin;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import tools.jackson.databind.ObjectMapper;

@TestAdmin
@SuppressWarnings("unchecked")
class AdminMessagesTest {

	@LocalServerPort
	int port;

	@Autowired
	ObjectMapper json;

	@Autowired
	JdbcTemplate jdbc;

	ClientAdmin admin;

	@BeforeEach
	void preparer() throws Exception {
		admin = ClientAdmin.connecte(port, json);
		jdbc.update("delete from message");
		jdbc.update("""
				insert into message (nom, email, entreprise, texte, recu_le, lu) values
				('Awa Camara', 'awa@exemple.gn', 'Exemple SA', 'Premier message, déjà lu.', '2026-11-01T10:00:00Z', true),
				('Mamadou Diallo', 'mamadou@exemple.gn', null, 'Second message, pas encore lu.', '2026-11-02T10:00:00Z', false)""");
	}

	List<Map<String, Object>> messages(String requete) throws Exception {
		return admin.lire("/api/admin/messages" + requete);
	}

	@Test
	void listeDuPlusRecentAuPlusAncien() throws Exception {
		var tous = messages("");
		assertThat(tous).extracting(m -> m.get("nom")).containsExactly("Mamadou Diallo", "Awa Camara");
		assertThat(tous.getFirst()).containsOnlyKeys("id", "nom", "email", "entreprise", "texte", "recuLe", "lu");
		assertThat(tous.getFirst().get("entreprise")).isNull();
		assertThat(tous.getLast().get("recuLe")).isEqualTo("2026-11-01T10:00:00Z");
		assertThat(messages("?nonLus=true")).extracting(m -> m.get("nom")).containsExactly("Mamadou Diallo");
		assertThat(messages("?nonLus=false")).hasSize(2);
	}

	@Test
	void marquerLuPuisSupprimer() throws Exception {
		var id = messages("?nonLus=true").getFirst().get("id");
		assertThat(admin.envoyer("PUT", "/api/admin/messages/" + id + "/lu", Map.of("lu", true)).statusCode())
			.isEqualTo(204);
		assertThat(messages("?nonLus=true")).isEmpty();
		assertThat(admin.envoyer("PUT", "/api/admin/messages/" + id + "/lu", Map.of("lu", false)).statusCode())
			.isEqualTo(204);
		assertThat(messages("?nonLus=true")).hasSize(1);
		assertThat(admin.envoyer("PUT", "/api/admin/messages/" + id + "/lu", Map.of()).statusCode()).isEqualTo(400);

		assertThat(admin.envoyer("DELETE", "/api/admin/messages/" + id, null).statusCode()).isEqualTo(204);
		assertThat(messages("")).hasSize(1);
		assertThat(admin.envoyer("DELETE", "/api/admin/messages/" + id, null).statusCode()).isEqualTo(404);
		assertThat(admin.envoyer("PUT", "/api/admin/messages/" + id + "/lu", Map.of("lu", true)).statusCode())
			.isEqualTo(404);
	}
}
