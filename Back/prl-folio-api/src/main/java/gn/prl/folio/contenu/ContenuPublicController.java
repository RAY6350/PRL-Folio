package gn.prl.folio.contenu;

import gn.prl.folio.fichiers.Fichier;
import java.util.ArrayList;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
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

	/** « lang=en » : version anglaise, champ par champ, le français servant de repli. */
	@GetMapping("/profil")
	public ProfilDto profil(@RequestParam(defaultValue = "fr") String lang) {
		var p = profils.findById(1).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
		var en = anglais(lang) && p.en != null ? p.en : new Anglais.ProfilEn(null, null, null, null);
		var cvAnglais = anglais(lang) && p.cvEn != null;
		return new ProfilDto(p.nom, Anglais.ou(en.titre(), p.titre), Anglais.ou(en.accroche(), p.accroche),
				Anglais.ou(en.ville(), p.ville), p.email, p.linkedin, cvAnglais ? "/api/cv/en" : "/api/cv",
				cvAnglais ? "en" : "fr", p.photo == null ? null : image(p.photo, Anglais.ou(en.photoAlt(), p.photoAlt)));
	}

	@GetMapping("/domaines")
	public List<DomaineDto> domaines(@RequestParam(defaultValue = "fr") String lang) {
		return domaines.findAllByOrderByOrdre().stream().map(d -> {
			var en = anglais(lang) && d.en != null ? d.en : new Anglais.DomaineEn(null, null, null);
			var competences = new ArrayList<DomaineDto.CompetenceDto>();
			for (int i = 0; i < d.competences.size(); i++) {
				var c = d.competences.get(i);
				competences.add(new DomaineDto.CompetenceDto(Anglais.ou(en.competences(), i, c.texte), c.statut));
			}
			return new DomaineDto(d.id, Anglais.ou(en.titre(), d.titre), Anglais.ou(en.resume(), d.resume), competences,
					d.preuves.stream().filter(p -> p.publie).map(p -> p.slug).toList());
		}).toList();
	}

	@GetMapping("/projets")
	public List<ProjetDto> projets(@RequestParam(defaultValue = "fr") String lang) {
		return projets.findByPublieTrueOrderByOrdre().stream().map(p -> projet(p, anglais(lang))).toList();
	}

	@GetMapping("/projets/{slug}")
	public ProjetDto projet(@PathVariable String slug, @RequestParam(defaultValue = "fr") String lang) {
		return projets.findBySlugAndPublieTrue(slug)
			.map(p -> projet(p, anglais(lang)))
			.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
	}

	@GetMapping("/parcours")
	public List<EtapeParcoursDto> parcours(@RequestParam(defaultValue = "fr") String lang) {
		return parcours.parOrdreDAffichage().stream().map(e -> {
			var en = anglais(lang) && e.en != null ? e.en : new Anglais.EtapeEn(null, null, null, null, null);
			return new EtapeParcoursDto(e.categorie, Anglais.ou(en.titre(), e.titre),
					Anglais.ou(en.organisation(), e.organisation), Anglais.ou(en.lieu(), e.lieu),
					Anglais.ou(en.periode(), e.periode), Anglais.ou(en.points(), e.points));
		}).toList();
	}

	private static boolean anglais(String lang) {
		return "en".equals(lang);
	}

	private ProjetDto projet(Projet p, boolean anglais) {
		var en = anglais && p.en != null ? p.en
				: new Anglais.ProjetEn(null, null, null, null, null, null, null, null, null, null, null);
		// Étapes et note du schéma vont ensemble : note anglaise seulement avec des étapes anglaises.
		var etapesEn = en.architecture() != null && !en.architecture().isEmpty();
		var architecture = p.architecture.isEmpty() ? null
				: new ArchitectureDto(Anglais.ou(en.architecture(), p.architecture),
						etapesEn ? Anglais.ou(en.architectureNote(), p.architectureNote) : p.architectureNote);
		var extraits = new ArrayList<ProjetDto.ExtraitDto>();
		for (int i = 0; i < p.extraits.size(); i++) {
			var e = p.extraits.get(i);
			extraits.add(new ProjetDto.ExtraitDto(Anglais.ou(en.extraits(), i, e.titre), e.code));
		}
		var captures = new ArrayList<ImageDto>();
		for (int i = 0; i < p.captures.size(); i++) {
			var c = p.captures.get(i);
			captures.add(image(c.fichier, Anglais.ou(en.captures(), i, c.alt)));
		}
		return new ProjetDto(p.slug, Anglais.ou(en.nom(), p.nom), p.type, p.statut, Anglais.ou(en.resume(), p.resume),
				Anglais.ou(en.probleme(), p.probleme), Anglais.ou(en.contexte(), p.contexte),
				Anglais.ou(en.fonctionnalites(), p.fonctionnalites), Anglais.ou(en.realisations(), p.realisations),
				Anglais.ou(en.exploitation(), p.exploitation), List.copyOf(p.stack), extraits, p.lien, captures,
				architecture);
	}

	private static ImageDto image(Fichier f, String alt) {
		return new ImageDto("/api/fichiers/" + f.getId(), alt, f.getLargeur(), f.getHauteur());
	}
}
