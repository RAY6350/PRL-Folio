package gn.prl.folio.admin.contenu;

import gn.prl.folio.contenu.Anglais;
import gn.prl.folio.admin.ErreurSaisie;
import gn.prl.folio.contenu.ArchitectureDto;
import gn.prl.folio.contenu.DomaineRepository;
import gn.prl.folio.contenu.Projet;
import gn.prl.folio.contenu.ProjetDto;
import gn.prl.folio.contenu.ProjetRepository;
import gn.prl.folio.fichiers.StockageFichiers;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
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
@RequestMapping("/api/admin/projets")
@Transactional
class AdminProjetsController {

	record ArchitectureSaisie(@NotNull(message = Contenu.OBLIGATOIRE) List<@NotBlank(message = Contenu.OBLIGATOIRE) String> etapes,
			String note) {
	}

	record ExtraitSaisi(@NotBlank(message = "Chaque extrait doit avoir un titre.") String titre,
			@NotBlank(message = "Chaque extrait doit contenir du code.") String code) {
	}

	/** Les captures sont rangées selon « ordre », puis renumérotées 0, 1, 2… */
	record CaptureSaisie(@NotNull(message = "Choisissez une image.") UUID fichierId,
			@NotBlank(message = "Chaque capture doit avoir un texte alternatif.") String alt, int ordre) {
	}

	/** Le « Projet » du front, plus « publie » ; les captures désignent des fichiers déjà téléversés. */
	record ProjetSaisi(
			@NotBlank(message = Contenu.OBLIGATOIRE) @Pattern(regexp = "[a-z0-9]+(-[a-z0-9]+)*", message = "Minuscules, chiffres et tirets seulement (ex. lab-reseau).") String slug,
			@NotBlank(message = Contenu.OBLIGATOIRE) String nom,
			@NotNull(message = Contenu.OBLIGATOIRE) @Pattern(regexp = "production|lab", message = "Type attendu : production ou lab.") String type,
			@Pattern(regexp = "en-ligne|en-developpement|interne", message = "Statut attendu : en-ligne, en-developpement ou interne.") String statut,
			@NotBlank(message = Contenu.OBLIGATOIRE) String resume,
			String probleme,
			@NotBlank(message = Contenu.OBLIGATOIRE) String contexte,
			List<@NotBlank(message = Contenu.OBLIGATOIRE) String> fonctionnalites,
			@NotNull(message = Contenu.OBLIGATOIRE) List<@NotBlank(message = Contenu.OBLIGATOIRE) String> realisations,
			@NotNull(message = Contenu.OBLIGATOIRE) List<@NotBlank(message = Contenu.OBLIGATOIRE) String> exploitation,
			@NotNull(message = Contenu.OBLIGATOIRE) List<@NotBlank(message = Contenu.OBLIGATOIRE) String> stack,
			List<@NotNull(message = Contenu.OBLIGATOIRE) @Valid ExtraitSaisi> extraits,
			@Pattern(regexp = "https?://\\S+", message = "Adresse http(s):// attendue.") String lien,
			@Valid ArchitectureSaisie architecture,
			@NotNull(message = Contenu.OBLIGATOIRE) Boolean publie,
			@NotNull(message = Contenu.OBLIGATOIRE) List<@NotNull(message = Contenu.OBLIGATOIRE) @Valid CaptureSaisie> captures,
			Anglais.ProjetEn en) {
	}

	record CaptureAdmin(UUID fichierId, String alt, int ordre, String src, Integer largeur, Integer hauteur) {
	}

	record ProjetAdmin(Long id, int ordre, boolean publie, String slug, String nom, String type, String statut,
			String resume, String probleme, String contexte, List<String> fonctionnalites, List<String> realisations,
			List<String> exploitation, List<String> stack, List<ProjetDto.ExtraitDto> extraits, String lien,
			ArchitectureDto architecture, List<CaptureAdmin> captures, Anglais.ProjetEn en) {
	}

	private final ProjetRepository projets;

	private final DomaineRepository domaines;

	private final StockageFichiers stockage;

	AdminProjetsController(ProjetRepository projets, DomaineRepository domaines, StockageFichiers stockage) {
		this.projets = projets;
		this.domaines = domaines;
		this.stockage = stockage;
	}

	/** Tous les projets, publiés ou non, dans l'ordre d'affichage. */
	@GetMapping
	List<ProjetAdmin> liste() {
		return projets.findAllByOrderByOrdre().stream().map(AdminProjetsController::dto).toList();
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	ProjetAdmin creer(@Valid @RequestBody ProjetSaisi s) {
		var p = new Projet();
		p.ordre = projets.findAll().stream().mapToInt(x -> x.ordre).max().orElse(0) + 1;
		appliquer(p, s);
		return dto(projets.save(p));
	}

	@PutMapping("/{id}")
	ProjetAdmin modifier(@PathVariable Long id, @Valid @RequestBody ProjetSaisi s) {
		var p = trouver(id);
		var anciennes = fichiersDes(p);
		appliquer(p, s);
		anciennes.removeAll(fichiersDes(p));
		stockage.supprimerOrphelins(anciennes);
		return dto(p);
	}

	/** Retire d'abord le projet des preuves (renumérotées sans trou), puis ses captures devenues orphelines. */
	@DeleteMapping("/{id}")
	ResponseEntity<Void> supprimer(@PathVariable Long id) {
		var p = trouver(id);
		for (var d : domaines.findAll()) {
			if (d.preuves.contains(p)) {
				d.preuves = new ArrayList<>(d.preuves.stream().filter(x -> x != p).toList());
			}
		}
		var fichiers = fichiersDes(p);
		projets.delete(p);
		stockage.supprimerOrphelins(fichiers);
		return ResponseEntity.noContent().build();
	}

	/** Corps : tous les identifiants de projets, chacun une fois, dans le nouvel ordre. */
	@PutMapping("/ordre")
	ResponseEntity<Void> reordonner(@RequestBody List<Long> ids) {
		var parId = projets.findAll().stream().collect(Collectors.toMap(p -> p.id, Function.identity()));
		if (ids.size() != parId.size() || !parId.keySet().equals(new HashSet<>(ids))) {
			throw new ErreurSaisie("ordre", "La liste doit contenir chaque projet une seule fois.");
		}
		for (int i = 0; i < ids.size(); i++) {
			parId.get(ids.get(i)).ordre = i + 1;
		}
		return ResponseEntity.noContent().build();
	}

	private void appliquer(Projet p, ProjetSaisi s) {
		projets.findBySlug(s.slug()).filter(autre -> autre != p).ifPresent(autre -> {
			throw new ErreurSaisie(409, "slug", "Ce slug est déjà utilisé.");
		});
		var captures = new ArrayList<Projet.Capture>();
		for (var c : s.captures().stream().sorted(Comparator.comparingInt(CaptureSaisie::ordre)).toList()) {
			var capture = new Projet.Capture();
			capture.fichier = stockage.trouver(c.fichierId())
				.filter(f -> Contenu.IMAGES.contains(f.getTypeMime()))
				.orElseThrow(() -> new ErreurSaisie("captures", "Image inconnue : téléversez-la d'abord."));
			capture.alt = c.alt().strip();
			captures.add(capture);
		}
		var etapes = s.architecture() == null ? List.<String>of() : s.architecture().etapes();
		var note = s.architecture() == null || s.architecture().note() == null ? "" : s.architecture().note().strip();
		p.slug = s.slug();
		p.nom = s.nom().strip();
		p.type = s.type();
		p.statut = s.statut();
		p.resume = s.resume().strip();
		p.probleme = s.probleme() == null || s.probleme().isBlank() ? null : s.probleme().strip();
		p.contexte = s.contexte().strip();
		p.lien = s.lien();
		p.publie = s.publie();
		// Nouvelles listes : Hibernate réécrit les lignes au lieu de les décaler une à une.
		p.realisations = nettoyer(s.realisations());
		p.exploitation = nettoyer(s.exploitation());
		p.stack = nettoyer(s.stack());
		// Champs ajoutés en V5 : absents d'un ancien client = listes vides.
		p.fonctionnalites = nettoyer(s.fonctionnalites() == null ? List.of() : s.fonctionnalites());
		p.extraits = new ArrayList<>((s.extraits() == null ? List.<ExtraitSaisi>of() : s.extraits()).stream().map(e -> {
			var extrait = new Projet.Extrait();
			extrait.titre = e.titre().strip();
			extrait.code = e.code().stripTrailing();
			return extrait;
		}).toList());
		p.architecture = nettoyer(etapes);
		p.architectureNote = etapes.isEmpty() || note.isEmpty() ? null : note;
		p.captures = captures;
		p.en = s.en() == null ? null : s.en().normaliser();
	}

	private static List<String> nettoyer(List<String> textes) {
		return new ArrayList<>(textes.stream().map(String::strip).toList());
	}

	private static List<UUID> fichiersDes(Projet p) {
		return new ArrayList<>(p.captures.stream().map(c -> c.fichier.getId()).toList());
	}

	private Projet trouver(Long id) {
		return projets.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
	}

	private static ProjetAdmin dto(Projet p) {
		var captures = new ArrayList<CaptureAdmin>();
		for (int i = 0; i < p.captures.size(); i++) {
			var f = p.captures.get(i).fichier;
			captures.add(new CaptureAdmin(f.getId(), p.captures.get(i).alt, i, "/api/fichiers/" + f.getId(),
					f.getLargeur(), f.getHauteur()));
		}
		var architecture = p.architecture.isEmpty() ? null
				: new ArchitectureDto(List.copyOf(p.architecture), p.architectureNote);
		return new ProjetAdmin(p.id, p.ordre, p.publie, p.slug, p.nom, p.type, p.statut, p.resume, p.probleme,
				p.contexte, List.copyOf(p.fonctionnalites), List.copyOf(p.realisations), List.copyOf(p.exploitation),
				List.copyOf(p.stack), ProjetDto.extraits(p), p.lien, architecture, captures, p.en);
	}
}
