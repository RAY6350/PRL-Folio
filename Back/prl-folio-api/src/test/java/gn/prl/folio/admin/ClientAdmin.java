package gn.prl.folio.admin;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.ByteArrayOutputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import tools.jackson.databind.ObjectMapper;

/** Client HTTP des tests d'administration : connecté (session + jeton CSRF) ou anonyme. */
public class ClientAdmin {

	private final int port;

	private final ObjectMapper json;

	/** En-tête Cookie et jeton CSRF ; session nulle pour un client anonyme. */
	private final String cookie;

	private final String xsrf;

	private ClientAdmin(int port, ObjectMapper json, String session) throws Exception {
		this.port = port;
		this.json = json;
		var entetes = session == null ? new String[0] : new String[] { "Cookie", "JSESSIONID=" + session };
		var moi = brut("GET", "/api/admin/moi", HttpRequest.BodyPublishers.noBody(), null, entetes);
		this.xsrf = ConnexionTest.cookie(moi, "XSRF-TOKEN");
		this.cookie = (session == null ? "" : "JSESSIONID=" + session + "; ") + "XSRF-TOKEN=" + xsrf;
	}

	public static ClientAdmin connecte(int port, ObjectMapper json) throws Exception {
		try (var client = HttpClient.newHttpClient()) {
			var r = client.send(HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/admin/connexion"))
				.header("Content-Type", "application/json")
				.POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(
						Map.of("email", ConnexionTest.EMAIL, "motDePasse", ConnexionTest.MDP))))
				.build(), HttpResponse.BodyHandlers.ofString());
			assertThat(r.statusCode()).isEqualTo(204);
			return new ClientAdmin(port, json, ConnexionTest.cookie(r, "JSESSIONID"));
		}
	}

	/** Sans session, mais avec un jeton CSRF valide : seul le manque de session peut refuser la requête. */
	public static ClientAdmin anonyme(int port, ObjectMapper json) throws Exception {
		return new ClientAdmin(port, json, null);
	}

	public HttpResponse<String> envoyer(String methode, String chemin, Object corps) throws Exception {
		var publieur = corps == null ? HttpRequest.BodyPublishers.noBody()
				: HttpRequest.BodyPublishers.ofString(json.writeValueAsString(corps));
		return brut(methode, chemin, publieur, "application/json", "Cookie", cookie, "X-XSRF-TOKEN", xsrf);
	}

	public HttpResponse<String> get(String chemin) throws Exception {
		return envoyer("GET", chemin, null);
	}

	/** Corps JSON de la réponse, après contrôle du statut. */
	@SuppressWarnings("unchecked")
	public <T> T lire(HttpResponse<String> r, int statut) throws Exception {
		assertThat(r.statusCode()).as(r.body()).isEqualTo(statut);
		return (T) json.readValue(r.body(), Object.class);
	}

	public <T> T lire(String chemin) throws Exception {
		return lire(get(chemin), 200);
	}

	/** POST multipart /api/admin/fichiers : part « fichier » (nom et type annoncés) et champ « usage ». */
	public HttpResponse<String> televerser(String usage, String nom, String type, byte[] contenu) throws Exception {
		var limite = "----limite-de-test-7d3f";
		var corps = new ByteArrayOutputStream();
		corps.write(("--" + limite + "\r\nContent-Disposition: form-data; name=\"usage\"\r\n\r\n" + usage + "\r\n")
			.getBytes(StandardCharsets.UTF_8));
		corps.write(("--" + limite + "\r\nContent-Disposition: form-data; name=\"fichier\"; filename=\"" + nom
				+ "\"\r\nContent-Type: " + type + "\r\n\r\n").getBytes(StandardCharsets.UTF_8));
		corps.write(contenu);
		corps.write(("\r\n--" + limite + "--\r\n").getBytes(StandardCharsets.UTF_8));
		return brut("POST", "/api/admin/fichiers", HttpRequest.BodyPublishers.ofByteArray(corps.toByteArray()),
				"multipart/form-data; boundary=" + limite, "Cookie", cookie, "X-XSRF-TOKEN", xsrf);
	}

	private HttpResponse<String> brut(String methode, String chemin, HttpRequest.BodyPublisher corps, String type,
			String... entetes) throws Exception {
		try (var client = HttpClient.newHttpClient()) {
			var requete = HttpRequest.newBuilder(URI.create("http://localhost:" + port + chemin)).method(methode, corps);
			if (type != null) {
				requete.header("Content-Type", type);
			}
			if (entetes.length > 0) {
				requete.headers(entetes);
			}
			return client.send(requete.build(), HttpResponse.BodyHandlers.ofString());
		}
	}
}
