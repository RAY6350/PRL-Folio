package gn.prl.folio.admin.contenu;

import gn.prl.folio.contenu.Anglais;
import gn.prl.folio.admin.ErreurSaisie;
import gn.prl.folio.contenu.Competence;
import gn.prl.folio.contenu.Domaine;
import gn.prl.folio.contenu.DomaineRepository;
import gn.prl.folio.contenu.Projet;
import gn.prl.folio.contenu.ProjetRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/admin/domaines")
@Transactional
class AdminDomainesController {

	/** « id » est ignoré en écriture : c'est celui du chemin. Preuves : slugs de projets, publiés ou non. */
	record DomaineAdmin(String id, @NotBlank(message = Contenu.OBLIGATOIRE) String titre,
			@NotBlank(message = Contenu.OBLIGATOIRE) String resume,
			@NotNull(message = Contenu.OBLIGATOIRE) List<@Valid @NotNull(message = Contenu.OBLIGATOIRE) CompetenceSaisie> competences,
			@NotNull(message = Contenu.OBLIGATOIRE) List<String> preuves,
			Anglais.DomaineEn en) {
	}

	record CompetenceSaisie(@NotBlank(message = Contenu.OBLIGATOIRE) String texte,
			@NotNull(message = Contenu.OBLIGATOIRE)
			@Pattern(regexp = Competence.STATUTS, message = "Statut attendu : production, lab ou apprentissage.") String statut) {
	}

	private final DomaineRepository domaines;

	private final ProjetRepository projets;

	AdminDomainesController(DomaineRepository domaines, ProjetRepository projets) {
		this.domaines = domaines;
		this.projets = projets;
	}

	@GetMapping
	List<DomaineAdmin> liste() {
		return domaines.findAllByOrderByOrdre().stream().map(AdminDomainesController::dto).toList();
	}

	@GetMapping("/{id}")
	DomaineAdmin lire(@PathVariable String id) {
		return dto(trouver(id));
	}

	@PutMapping("/{id}")
	DomaineAdmin modifier(@PathVariable String id, @Valid @RequestBody DomaineAdmin s) {
		var d = trouver(id);
		if (new HashSet<>(s.preuves()).size() != s.preuves().size()) {
			throw new ErreurSaisie("preuves", "Un projet ne peut apparaître qu'une fois.");
		}
		var preuves = new ArrayList<Projet>();
		for (var slug : s.preuves()) {
			preuves.add(projets.findBySlug(slug)
				.orElseThrow(() -> new ErreurSaisie("preuves", "Projet inconnu : « " + slug + " ».")));
		}
		d.titre = s.titre().strip();
		d.resume = s.resume().strip();
		// Nouvelles listes (pas clear/addAll) : Hibernate réécrit toutes les lignes, sans conflit d'« ordre ».
		d.competences = new ArrayList<>(s.competences().stream().map(c -> new Competence(c.texte().strip(), c.statut())).toList());
		d.preuves = preuves;
		// « en » absent : traduction inchangée ; présent mais vide : traduction effacée.
		if (s.en() != null) {
			d.en = s.en().normaliser();
		}
		return dto(d);
	}

	private Domaine trouver(String id) {
		return domaines.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
	}

	private static DomaineAdmin dto(Domaine d) {
		return new DomaineAdmin(d.id, d.titre, d.resume,
				d.competences.stream().map(c -> new CompetenceSaisie(c.texte, c.statut)).toList(),
				d.preuves.stream().map(p -> p.slug).toList(), d.en);
	}
}
