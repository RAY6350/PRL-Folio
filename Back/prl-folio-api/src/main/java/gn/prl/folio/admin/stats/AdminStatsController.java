package gn.prl.folio.admin.stats;

import gn.prl.folio.admin.ErreurSaisie;
import java.sql.Array;
import java.sql.SQLException;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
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

	/** Une personne un jour donné : arrivée, provenance, appareil, pages lues puis gestes, dans l'ordre. */
	record Visite(Instant debut, String source, String appareil, String ville, String reseau, List<String> pages,
			List<String> actions) {
	}

	record Stats(List<ParJour> vuesParJour, List<ParPage> vuesParPage, List<ParJour> cvParJour, int messagesNonLus,
			List<Compte> sources, List<Compte> appareils, List<ParJour> visiteursParJour, List<Compte> actions,
			List<Visite> visites) {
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
				comptes("action", depuis), visites(depuis));
	}

	/** Les 50 dernières visites de la période. */
	private List<Visite> visites(LocalDate depuis) {
		return jdbc.query("""
				select v.debut, v.source, v.appareil, v.ville, v.reseau,
				       array_agg(k.cle order by k.quand) filter (where k.cle like '/%'),
				       array_agg(substring(k.cle from 8) order by k.quand) filter (where k.cle like 'action:%')
				from visiteur_jour v left join vue_visiteur k on k.jour = v.jour and k.empreinte = v.empreinte
				where v.debut is not null and v.jour >= ?
				group by v.jour, v.empreinte order by v.debut desc limit 50""",
				(r, i) -> new Visite(r.getObject(1, OffsetDateTime.class).toInstant(), r.getString(2), r.getString(3),
						r.getString(4), r.getString(5), textes(r.getArray(6)), textes(r.getArray(7))),
				depuis);
	}

	private static List<String> textes(Array tableau) throws SQLException {
		return tableau == null ? List.of() : List.of((String[]) tableau.getArray());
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
