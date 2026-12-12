package gn.prl.folio.admin.stats;

import gn.prl.folio.admin.ErreurSaisie;
import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Tableau de bord. Les jours sans vue ni téléchargement sont absents des listes (le front complète par 0). */
@RestController
class AdminStatsController {

	private static final ZoneId ZONE = ZoneId.of("Africa/Conakry");

	record ParJour(LocalDate date, int total) {
	}

	record ParPage(String chemin, int total) {
	}

	/** Provenance (« ref:linkedin », « google.com », « direct ») ou appareil (« mobile », « ordinateur »). */
	record Compte(String valeur, int total) {
	}

	record Stats(List<ParJour> vuesParJour, List<ParPage> vuesParPage, List<ParJour> cvParJour, int messagesNonLus,
			List<Compte> sources, List<Compte> appareils, List<ParJour> visiteursParJour, List<Compte> actions) {
	}

	private final JdbcTemplate jdbc;

	private final Clock horloge;

	AdminStatsController(JdbcTemplate jdbc, Clock horloge) {
		this.jdbc = jdbc;
		this.horloge = horloge;
	}

	/** Les « jours » derniers jours, aujourd'hui compris. */
	@GetMapping("/api/admin/stats")
	Stats stats(@RequestParam(defaultValue = "30") int jours) {
		if (jours < 1 || jours > 365) {
			throw new ErreurSaisie("jours", "Entre 1 et 365 jours.");
		}
		var depuis = LocalDate.ofInstant(horloge.instant(), ZONE).minusDays(jours - 1);
		return new Stats(
				jdbc.query("select jour, sum(total) from vue_jour where jour >= ? group by jour order by jour",
						(r, i) -> new ParJour(r.getObject(1, LocalDate.class), r.getInt(2)), depuis),
				jdbc.query("""
						select chemin, sum(total) from vue_jour where jour >= ?
						group by chemin order by sum(total) desc, chemin""",
						(r, i) -> new ParPage(r.getString(1), r.getInt(2)), depuis),
				jdbc.query("select jour, total from telechargement_cv_jour where jour >= ? order by jour",
						(r, i) -> new ParJour(r.getObject(1, LocalDate.class), r.getInt(2)), depuis),
				jdbc.queryForObject("select count(*) from message where not lu", Integer.class),
				comptes("source", depuis), comptes("appareil", depuis),
				jdbc.query("select jour, count(*) from visiteur_jour where jour >= ? group by jour order by jour",
						(r, i) -> new ParJour(r.getObject(1, LocalDate.class), r.getInt(2)), depuis),
				comptes("action", depuis));
	}

	/** Remise à zéro de la mesure (chiffres d'essai). Les messages ne sont pas touchés. */
	@DeleteMapping("/api/admin/stats")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	@Transactional
	void remettreAZero() {
		for (var table : List.of("vue_jour", "vue_visiteur", "visiteur_jour", "mesure_jour", "telechargement_cv_jour")) {
			jdbc.update("delete from " + table);
		}
	}

	private List<Compte> comptes(String dimension, LocalDate depuis) {
		return jdbc.query("""
				select valeur, sum(total) from mesure_jour where dimension = ? and jour >= ?
				group by valeur order by sum(total) desc, valeur""", (r, i) -> new Compte(r.getString(1), r.getInt(2)),
				dimension, depuis);
	}
}
