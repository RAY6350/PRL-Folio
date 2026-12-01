package gn.prl.folio.contenu;

import gn.prl.folio.fichiers.Fichier;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/public")
@Transactional(readOnly = true)
public class ContenuPublicController {

	private final ProfilRepository profils;
	private final DomaineRepository domaines;
	private final ProjetRepository projets;
	private final EtapeParcoursRepository parcours;

	ContenuPublicController(ProfilRepository profils, DomaineRepository domaines, ProjetRepository projets,
			EtapeParcoursRepository parcours) {
		this.profils = profils;
		this.domaines = domaines;
		this.projets = projets;
		this.parcours = parcours;
	}

	@GetMapping("/profil")
	public ProfilDto profil() {
		var p = profils.findById(1).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
		return new ProfilDto(p.nom, p.titre, p.accroche, p.ville, p.email, p.linkedin, "/api/cv",
				p.photo == null ? null : image(p.photo, p.photoAlt));
	}

	@GetMapping("/domaines")
	public List<DomaineDto> domaines() {
		return domaines.findAllByOrderByOrdre().stream()
			.map(d -> new DomaineDto(d.id, d.titre, d.resume,
					d.competences.stream().map(c -> new DomaineDto.CompetenceDto(c.texte, c.statut)).toList(),
					d.preuves.stream().filter(p -> p.publie).map(p -> p.slug).toList()))
			.toList();
	}

	@GetMapping("/projets")
	public List<ProjetDto> projets() {
		return projets.findByPublieTrueOrderByOrdre().stream().map(this::projet).toList();
	}

	@GetMapping("/projets/{slug}")
	public ProjetDto projet(@PathVariable String slug) {
		return projets.findBySlugAndPublieTrue(slug)
			.map(this::projet)
			.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
	}

	@GetMapping("/parcours")
	public List<EtapeParcoursDto> parcours() {
		return parcours.parOrdreDAffichage().stream()
			.map(e -> new EtapeParcoursDto(e.categorie, e.titre, e.organisation, e.lieu, e.periode,
					List.copyOf(e.points)))
			.toList();
	}

	private ProjetDto projet(Projet p) {
		var architecture = p.architecture.isEmpty() ? null
				: new ArchitectureDto(List.copyOf(p.architecture), p.architectureNote);
		return new ProjetDto(p.slug, p.nom, p.type, p.statut, p.resume, p.probleme, p.contexte,
				List.copyOf(p.fonctionnalites), List.copyOf(p.realisations), List.copyOf(p.exploitation),
				List.copyOf(p.stack), ProjetDto.extraits(p), p.lien,
				p.captures.stream().map(c -> image(c.fichier, c.alt)).toList(), architecture);
	}

	private static ImageDto image(Fichier f, String alt) {
		return new ImageDto("/api/fichiers/" + f.getId(), alt, f.getLargeur(), f.getHauteur());
	}
}
