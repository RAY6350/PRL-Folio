package gn.prl.folio.admin;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/** Crée l'administrateur unique depuis ADMIN_EMAIL / ADMIN_PASSWORD si la table est vide. */
@Component
class AmorceAdmin implements ApplicationRunner {

	private static final int LONGUEUR_MIN = 12;

	private final AdminRepository admins;

	private final PasswordEncoder encodeur;

	private final String email;

	private final String motDePasse;

	AmorceAdmin(AdminRepository admins, PasswordEncoder encodeur, @Value("${admin.email:}") String email,
			@Value("${admin.password:}") String motDePasse) {
		this.admins = admins;
		this.encodeur = encodeur;
		this.email = email;
		this.motDePasse = motDePasse;
	}

	@Override
	public void run(ApplicationArguments args) {
		// Un admin existe déjà : il reste valable même si les variables ont été retirées.
		if (admins.count() > 0) {
			return;
		}
		if (email == null || email.isBlank()) {
			throw new IllegalStateException("ADMIN_EMAIL est requis pour créer l'administrateur.");
		}
		if (motDePasse == null || motDePasse.length() < LONGUEUR_MIN) {
			// Jamais le mot de passe dans le message.
			throw new IllegalStateException("ADMIN_PASSWORD doit faire au moins " + LONGUEUR_MIN + " caractères.");
		}
		admins.save(new Admin(email.trim(), encodeur.encode(motDePasse)));
	}
}
