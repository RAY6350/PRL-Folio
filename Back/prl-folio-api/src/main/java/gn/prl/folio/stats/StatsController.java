package gn.prl.folio.stats;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.regex.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Compteurs par jour et par page : ni cookie, ni IP. Toujours 204, compté ou non. */
@RestController
class StatsController {

	private static final ZoneId ZONE = ZoneId.of("Africa/Conakry");

	private static final Pattern ROBOT = Pattern.compile("bot|crawl|spider|slurp|preview", Pattern.CASE_INSENSITIVE);

	private static final String PREFIXE_PROJET = "/projets/";

	private static final String PREFIXE_PROJET_EN = "/en/projects/";

	record Vue(String chemin) {
	}

	private final JdbcTemplate jdbc;

	private final Clock horloge;

	StatsController(JdbcTemplate jdbc, Clock horloge) {
		this.jdbc = jdbc;
		this.horloge = horloge;
	}

	@PostMapping("/api/stats/vue")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	void vue(@RequestBody Vue vue, @RequestHeader(value = "User-Agent", required = false) String agent) {
		// Sans User-Agent : client scripté, pas un navigateur.
		if (agent == null || ROBOT.matcher(agent).find() || !pageConnue(vue.chemin())) {
			return;
		}
		jdbc.update("""
				insert into vue_jour (jour, chemin, total) values (?, ?, 1)
				on conflict (jour, chemin) do update set total = vue_jour.total + 1""",
				LocalDate.ofInstant(horloge.instant(), ZONE), vue.chemin());
	}

	/** « / », « /en », ou « /projets/<slug> » et « /en/projects/<slug> » d'un projet publié ; 200 caractères au plus. */
	private boolean pageConnue(String chemin) {
		if (chemin == null || chemin.length() > 200) {
			return false;
		}
		if (chemin.equals("/") || chemin.equals("/en")) {
			return true;
		}
		var prefixe = chemin.startsWith(PREFIXE_PROJET) ? PREFIXE_PROJET
				: chemin.startsWith(PREFIXE_PROJET_EN) ? PREFIXE_PROJET_EN : null;
		return prefixe != null && jdbc.queryForObject("select exists (select 1 from projet where slug = ? and publie)",
				Boolean.class, chemin.substring(prefixe.length()));
	}
}
