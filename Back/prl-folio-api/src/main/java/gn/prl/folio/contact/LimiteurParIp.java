package gn.prl.folio.contact;

import jakarta.servlet.http.HttpServletRequest;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

/**
 * Fenêtre glissante par (usage, IP). L'IP n'est ni stockée en base ni journalisée.
 *
 * ponytail: mémoire seulement, remis à zéro au redémarrage, valable pour une seule instance de l'API ; passer à
 * Bucket4j + Redis si l'API tourne un jour sur plusieurs instances.
 */
@Component
public class LimiteurParIp {

	/** Plafond de clés : au-delà, les fenêtres expirées sont purgées, puis les nouvelles clés refusées. */
	private static final int MAX_CLES = 10_000;

	/** Un balayage complet au plus par intervalle, pour qu'une inondation ne rende pas chaque appel O(n). */
	private static final Duration INTERVALLE_BALAYAGE = Duration.ofMinutes(1);

	/** Longueur max d'une IPv6 textuelle : borne la taille des clés. */
	private static final int LONGUEUR_IP_MAX = 45;

	private record Cle(String usage, String ip) {
	}

	/** Instants des appels autorisés encore dans la fenêtre (au plus « max »). */
	private record Fenetre(Duration duree, ArrayDeque<Instant> instants) {

		boolean expiree(Instant maintenant) {
			return instants.isEmpty() || !instants.peekLast().isAfter(maintenant.minus(duree));
		}
	}

	private final Clock horloge;

	private final int maxCles;

	private final ConcurrentHashMap<Cle, Fenetre> fenetres = new ConcurrentHashMap<>();

	/** Instant (epoch ms) à partir duquel un nouveau balayage est permis. */
	private final AtomicLong prochainBalayage = new AtomicLong(Long.MIN_VALUE);

	@Autowired
	public LimiteurParIp(Clock horloge) {
		this(horloge, MAX_CLES);
	}

	LimiteurParIp(Clock horloge, int maxCles) {
		this.horloge = horloge;
		this.maxCles = maxCles;
	}

	/** Première valeur de X-Forwarded-For (posée par le reverse proxy), sinon l'adresse distante. */
	public static String ipDe(HttpServletRequest requete) {
		var transmise = requete.getHeader("X-Forwarded-For");
		var ip = transmise == null ? "" : transmise.split(",", 2)[0].trim();
		if (ip.isEmpty()) {
			ip = requete.getRemoteAddr();
		}
		return ip.length() > LONGUEUR_IP_MAX ? ip.substring(0, LONGUEUR_IP_MAX) : ip;
	}

	/**
	 * Vrai (et l'appel est compté) si moins de « max » appels autorisés dans la fenêtre. Table pleine : les clés
	 * déjà suivies continuent d'être servies, les nouvelles sont refusées (on échoue fermé).
	 */
	public boolean autoriser(String ip, String usage, int max, Duration fenetre) {
		var maintenant = horloge.instant();
		var debut = maintenant.minus(fenetre);
		if (fenetres.size() >= maxCles) {
			balayer(maintenant);
		}
		var autorise = new boolean[1];
		fenetres.compute(new Cle(usage, ip), (cle, f) -> {
			if (f == null && fenetres.size() >= maxCles) {
				return null;
			}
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
		return autorise[0];
	}

	/** Vrai si « max » appels sont déjà comptés dans la fenêtre. Ne compte rien. */
	public boolean atteint(String ip, String usage, int max, Duration fenetre) {
		var debut = horloge.instant().minus(fenetre);
		var n = new long[1];
		fenetres.computeIfPresent(new Cle(usage, ip), (cle, f) -> {
			n[0] = f.instants().stream().filter(i -> i.isAfter(debut)).count();
			return f;
		});
		return n[0] >= max;
	}

	private void balayer(Instant maintenant) {
		var prevu = prochainBalayage.get();
		var ms = maintenant.toEpochMilli();
		if (ms < prevu || !prochainBalayage.compareAndSet(prevu, ms + INTERVALLE_BALAYAGE.toMillis())) {
			return;
		}
		fenetres.keySet().forEach(cle -> fenetres.computeIfPresent(cle, (c, f) -> f.expiree(maintenant) ? null : f));
	}

	public void reinitialiser() {
		fenetres.clear();
		prochainBalayage.set(Long.MIN_VALUE);
	}
}
