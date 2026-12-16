package gn.prl.folio.stats;

import gn.prl.folio.contact.LimiteurParIp;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * Compteurs par jour : pages vues, provenance des visites, appareil, visiteurs différents, signes d'intérêt. Une même
 * page (ou un même clic) compte une fois par visiteur et par jour. Ni cookie, ni IP conservée (voir
 * EmpreinteVisiteur). Toujours 204, compté ou non.
 */
@RestController
class StatsController {

	private static final ZoneId ZONE = ZoneId.of("Africa/Conakry");

	private static final Pattern ROBOT = Pattern.compile("bot|crawl|spider|slurp|preview|headless|lighthouse", Pattern.CASE_INSENSITIVE);

	private static final Pattern MOBILE = Pattern.compile("Mobi|Android|iPhone|iPad", Pattern.CASE_INSENSITIVE);

	/** Lien de suivi : /?ref=linkedin. */
	private static final Pattern REF = Pattern.compile("[a-z0-9_-]{1,40}");

	/** Nom de site référent (sans chemin ni paramètres). */
	private static final Pattern HOTE = Pattern.compile("[a-z0-9-]+(\\.[a-z0-9-]+)+");

	/** Au-delà, les provenances nouvelles du jour sont rangées sous « autres » (un client ne peut pas gonfler la base). */
	private static final int MAX_SOURCES_PAR_JOUR = 100;

	private static final String PREFIXE_PROJET = "/projets/";

	private static final String PREFIXE_PROJET_EN = "/en/projects/";

	/** Signes d'intérêt : écrire, LinkedIn, ouvrir un projet en ligne, enregistrer le CV en ligne, télécharger le CV. */
	private static final Set<String> ACTIONS = Set.of("courriel", "linkedin", "site", "pdf", "cv");

	/** Une page vue (« chemin ») ou un signe d'intérêt (« action »). « entree » : première page comptée, avec sa provenance. */
	record Vue(String chemin, String ref, String referent, Boolean entree, String action) {
	}

	private final JdbcTemplate jdbc;

	private final Clock horloge;

	private final EmpreinteVisiteur empreintes;

	StatsController(JdbcTemplate jdbc, Clock horloge, EmpreinteVisiteur empreintes) {
		this.jdbc = jdbc;
		this.horloge = horloge;
		this.empreintes = empreintes;
	}

	@PostMapping("/api/stats/vue")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	void vue(@RequestBody Vue vue, @RequestHeader(value = "User-Agent", required = false) String agent,
			HttpServletRequest requete) {
		// Sans User-Agent : client scripté, pas un navigateur.
		if (agent == null || ROBOT.matcher(agent).find()) {
			return;
		}
		var jour = LocalDate.ofInstant(horloge.instant(), ZONE);
		var empreinte = empreintes.de(jour, LimiteurParIp.ipDe(requete), agent);
		if (vue.action() != null) {
			if (ACTIONS.contains(vue.action()) && premiereFois(jour, empreinte, "action:" + vue.action())) {
				compter(jour, "action", vue.action());
			}
			return;
		}
		if (!pageConnue(vue.chemin())) {
			return;
		}
		if (premiereFois(jour, empreinte, vue.chemin())) {
			jdbc.update("""
					insert into vue_jour (jour, chemin, total) values (?, ?, 1)
					on conflict (jour, chemin) do update set total = vue_jour.total + 1""", jour, vue.chemin());
		}
		var appareil = MOBILE.matcher(agent).find() ? "mobile" : "ordinateur";
		var nouveau = jdbc.update("""
				insert into visiteur_jour (jour, empreinte, debut, appareil) values (?, ?, ?, ?)
				on conflict do nothing""", jour, empreinte, maintenant(), appareil) == 1;
		if (Boolean.TRUE.equals(vue.entree())) {
			var source = source(vue);
			// Au journal, un lien de suivi l'emporte, même si la personne était déjà passée « en direct » ce jour-là.
			jdbc.update("""
					update visiteur_jour set source = ? where jour = ? and empreinte = ?
					and (source is null or (source not like 'ref:%' and ? like 'ref:%'))""", source, jour, empreinte,
					source);
			if (nouveau) {
				compter(jour, "source", source);
				compter(jour, "appareil", appareil);
			}
		}
	}

	private boolean premiereFois(LocalDate jour, String empreinte, String cle) {
		return jdbc.update("""
				insert into vue_visiteur (jour, empreinte, cle, quand) values (?, ?, ?, ?)
				on conflict do nothing""", jour, empreinte, cle, maintenant()) == 1;
	}

	private Object maintenant() {
		return horloge.instant().atOffset(ZoneOffset.UTC);
	}

	/** Lien de suivi s'il y en a un, sinon le site d'où vient la visite, sinon « direct ». */
	private static String source(Vue vue) {
		var ref = vue.ref() == null ? "" : vue.ref().toLowerCase(Locale.ROOT);
		if (REF.matcher(ref).matches()) {
			return "ref:" + ref;
		}
		var hote = vue.referent() == null ? "" : vue.referent().toLowerCase(Locale.ROOT);
		if (hote.startsWith("www.")) {
			hote = hote.substring(4);
		}
		return hote.length() <= 100 && HOTE.matcher(hote).matches() ? hote : "direct";
	}

	private void compter(LocalDate jour, String dimension, String valeur) {
		if ("source".equals(dimension) && !existe(jour, dimension, valeur) && jdbc.queryForObject(
				"select count(*) from mesure_jour where jour = ? and dimension = 'source'", Integer.class,
				jour) >= MAX_SOURCES_PAR_JOUR) {
			valeur = "autres";
		}
		jdbc.update("""
				insert into mesure_jour (jour, dimension, valeur, total) values (?, ?, ?, 1)
				on conflict (jour, dimension, valeur) do update set total = mesure_jour.total + 1""", jour, dimension,
				valeur);
	}

	private boolean existe(LocalDate jour, String dimension, String valeur) {
		return jdbc.queryForObject(
				"select exists (select 1 from mesure_jour where jour = ? and dimension = ? and valeur = ?)",
				Boolean.class, jour, dimension, valeur);
	}

	/** « / », « /en », ou « /projets/<slug> » et « /en/projects/<slug> » d'un projet publié ; 200 caractères au plus. */
	private boolean pageConnue(String chemin) {
		if (chemin == null || chemin.length() > 200) {
			return false;
		}
		if (chemin.equals("/") || chemin.equals("/en") || chemin.equals("/cv") || chemin.equals("/en/cv") || chemin.equals("/cv/devops")
				|| chemin.equals("/en/cv/devops")) {
			return true;
		}
		var prefixe = chemin.startsWith(PREFIXE_PROJET) ? PREFIXE_PROJET
				: chemin.startsWith(PREFIXE_PROJET_EN) ? PREFIXE_PROJET_EN : null;
		return prefixe != null && jdbc.queryForObject("select exists (select 1 from projet where slug = ? and publie)",
				Boolean.class, chemin.substring(prefixe.length()));
	}

}
