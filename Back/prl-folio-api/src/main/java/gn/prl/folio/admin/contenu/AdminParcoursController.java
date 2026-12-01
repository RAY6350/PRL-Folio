package gn.prl.folio.admin.contenu;

import gn.prl.folio.contenu.Anglais;
import gn.prl.folio.contenu.EtapeParcours;
import gn.prl.folio.contenu.EtapeParcoursRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.util.ArrayList;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/admin/parcours")
@Transactional
class AdminParcoursController {

	/** « ordre » (rang dans la catégorie) est facultatif : à la création, en fin de catégorie ; sinon inchangé. */
	record EtapeSaisie(
			@NotNull(message = Contenu.OBLIGATOIRE) @Pattern(regexp = "experience|formation|formation-complementaire", message = "Catégorie attendue : experience, formation ou formation-complementaire.") String categorie,
			@NotBlank(message = Contenu.OBLIGATOIRE) String titre,
			@NotBlank(message = Contenu.OBLIGATOIRE) String organisation,
			@NotBlank(message = Contenu.OBLIGATOIRE) String lieu,
			@NotBlank(message = Contenu.OBLIGATOIRE) String periode,
			@NotNull(message = Contenu.OBLIGATOIRE) List<@NotBlank(message = Contenu.OBLIGATOIRE) String> points,
			Integer ordre,
			Anglais.EtapeEn en) {
	}

	record EtapeAdmin(Long id, String categorie, String titre, String organisation, String lieu, String periode,
			List<String> points, int ordre, Anglais.EtapeEn en) {
	}

	private final EtapeParcoursRepository parcours;

	AdminParcoursController(EtapeParcoursRepository parcours) {
		this.parcours = parcours;
	}

	/** Dans l'ordre du site : expériences, formations, formations complémentaires. */
	@GetMapping
	List<EtapeAdmin> liste() {
		return parcours.parOrdreDAffichage().stream().map(AdminParcoursController::dto).toList();
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	EtapeAdmin creer(@Valid @RequestBody EtapeSaisie s) {
		var e = new EtapeParcours();
		e.ordre = s.ordre() != null ? s.ordre()
				: parcours.findAll().stream().filter(x -> x.categorie.equals(s.categorie())).mapToInt(x -> x.ordre)
					.max().orElse(0) + 1;
		appliquer(e, s);
		return dto(parcours.save(e));
	}

	@PutMapping("/{id}")
	EtapeAdmin modifier(@PathVariable Long id, @Valid @RequestBody EtapeSaisie s) {
		var e = trouver(id);
		if (s.ordre() != null) {
			e.ordre = s.ordre();
		}
		appliquer(e, s);
		return dto(e);
	}

	@DeleteMapping("/{id}")
	ResponseEntity<Void> supprimer(@PathVariable Long id) {
		parcours.delete(trouver(id));
		return ResponseEntity.noContent().build();
	}

	private static void appliquer(EtapeParcours e, EtapeSaisie s) {
		e.categorie = s.categorie();
		e.titre = s.titre().strip();
		e.organisation = s.organisation().strip();
		e.lieu = s.lieu().strip();
		e.periode = s.periode().strip();
		e.points = new ArrayList<>(s.points().stream().map(String::strip).toList());
		if (s.en() != null) {
			e.en = s.en().normaliser();
		}
	}

	private EtapeParcours trouver(Long id) {
		return parcours.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
	}

	private static EtapeAdmin dto(EtapeParcours e) {
		return new EtapeAdmin(e.id, e.categorie, e.titre, e.organisation, e.lieu, e.periode, List.copyOf(e.points),
				e.ordre, e.en);
	}
}
