package gn.prl.folio.admin;

import gn.prl.folio.contact.LimiteurParIp;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.security.Principal;
import java.time.Clock;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/** Connexion par session ; la déconnexion est assurée par le filtre de Spring Security (SecuriteConfig). */
@RestController
class ConnexionController {

	private static final int MAX_ECHECS = 5;

	private static final Duration FENETRE = Duration.ofMinutes(15);

	record Identifiants(String email, String motDePasse, String code) {
	}

	private final AdminRepository admins;

	private final PasswordEncoder encodeur;

	/**
	 * Limiteur propre à la connexion : le trafic du formulaire de contact ne peut pas le remplir. Un
	 * X-Forwarded-For forgé, lui, le pourrait : la vraie protection est le reverse proxy, qui écrase cet en-tête.
	 */
	private final LimiteurParIp echecs;

	/** Comparé quand l'email est inconnu, pour que la durée de réponse ne trahisse pas l'email. */
	private final String hashFactice;

	private final Totp totp;

	private final SecurityContextRepository depot = new HttpSessionSecurityContextRepository();

	ConnexionController(AdminRepository admins, PasswordEncoder encodeur, Clock horloge, Totp totp) {
		this.totp = totp;
		this.admins = admins;
		this.encodeur = encodeur;
		this.echecs = new LimiteurParIp(horloge);
		this.hashFactice = encodeur.encode("hash-factice-jamais-utilise");
	}

	@PostMapping("/api/admin/connexion")
	ResponseEntity<?> connexion(@RequestBody Identifiants id, HttpServletRequest requete,
			HttpServletResponse reponse) {
		var ip = LimiteurParIp.ipDe(requete);
		// Place réservée AVANT le contrôle du mot de passe (atomique) : des essais parallèles ne dépassent pas
		// MAX_ECHECS, et une table pleine refuse (échec fermé). Rendue en cas de succès.
		if (!echecs.autoriser(ip, "connexion", MAX_ECHECS, FENETRE)) {
			return trop();
		}
		var admin = id.email() == null ? null : admins.findByEmail(id.email().trim()).orElse(null);
		var mdp = id.motDePasse() == null ? "" : id.motDePasse();
		var ok = encodeur.matches(mdp, admin == null ? hashFactice : admin.motDePasseHash) && admin != null;
		// Le code n'est vérifié (et consommé) qu'après un bon mot de passe ; même réponse dans les deux cas.
		if (!ok || !totp.accepter(id.code())) {
			return ResponseEntity.status(401).body(Map.of("erreur", "Email, mot de passe ou code incorrect."));
		}
		echecs.rembourser(ip, "connexion");
		// Fixation de session : nouvel identifiant si une session existait déjà.
		if (requete.getSession(false) != null) {
			requete.changeSessionId();
		}
		var contexte = SecurityContextHolder.createEmptyContext();
		contexte.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(admin.email, null, List.of()));
		SecurityContextHolder.setContext(contexte);
		depot.saveContext(contexte, requete, reponse);
		return ResponseEntity.noContent().build();
	}

	@GetMapping("/api/admin/moi")
	Map<String, String> moi(Principal principal) {
		return Map.of("email", principal.getName());
	}

	private static ResponseEntity<?> trop() {
		return ResponseEntity.status(429).body(Map.of("erreur", "Trop d'essais. Réessayez dans 15 minutes."));
	}
}
