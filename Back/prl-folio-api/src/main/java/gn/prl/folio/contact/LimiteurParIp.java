package gn.prl.folio.contact;

import jakarta.servlet.http.HttpServletRequest;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Component;

/**
 * Fenêtre glissante par (usage, IP). L'IP n'est ni stockée en base ni journalisée.
 *
 * ponytail: mémoire seulement, remis à zéro au redémarrage, valable pour une seule instance de l'API ; passer à
 * Bucket4j + Redis si l'API tourne un jour sur plusieurs instances.
 */
@Component
public class LimiteurParIp {

	/** Au-delà, les fenêtres expirées sont purgées (balayage complet, acceptable à ce volume). */
	private static final int MAX_CLES = 10_000;

	private record Cle(String usage, String ip) {
	}

	/** Instants des appels autorisés encore dans la fenêtre (au plus « max »). */
	private record Fenetre(Duration duree, ArrayDeque<Instant> instants) {

		boolean expiree(Instant maintenant) {
			return instants.isEmpty() || !instants.peekLast().isAfter(maintenant.minus(duree));
		}
	}

	private final Clock horloge;

	private final ConcurrentHashMap<Cle, Fenetre> fenetres = new ConcurrentHashMap<>();

	public LimiteurParIp(Clock horloge) {
		this.horloge = horloge;
	}

	/** Première valeur de X-Forwarded-For (posée par le reverse proxy), sinon l'adresse distante. */
	public static String ipDe(HttpServletRequest requete) {
		var transmise = requete.getHeader("X-Forwarded-For");
		if (transmise != null && !transmise.isBlank()) {
			return transmise.split(",")[0].trim();
		}
		return requete.getRemoteAddr();
	}

	/** Vrai (et l'appel est compté) si moins de « max » appels autorisés dans la fenêtre. */
	public boolean autoriser(String ip, String usage, int max, Duration fenetre) {
		var maintenant = horloge.instant();
		var debut = maintenant.minus(fenetre);
		var autorise = new boolean[1];
		fenetres.compute(new Cle(usage, ip), (cle, f) -> {
			var instants = f == null ? new ArrayDeque<Instant>() : f.instants();
			while (!instants.isEmpty() && !instants.peekFirst().isAfter(debut)) {
				instants.pollFirst();
			}
			autorise[0] = instants.size() < max;
			if (autorise[0]) {
				instants.addLast(maintenant);
			}
			return instants.isEmpty() ? null : new Fenetre(fenetre, instants);
		});
		if (fenetres.size() > MAX_CLES) {
			fenetres.keySet().forEach(cle -> fenetres.computeIfPresent(cle, (c, f) -> f.expiree(maintenant) ? null : f));
		}
		return autorise[0];
	}

	public void reinitialiser() {
		fenetres.clear();
	}
}
