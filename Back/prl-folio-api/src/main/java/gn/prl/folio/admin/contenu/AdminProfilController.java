package gn.prl.folio.admin.contenu;

import gn.prl.folio.contenu.Anglais;
import gn.prl.folio.admin.ErreurSaisie;
import gn.prl.folio.contenu.ProfilRepository;
import gn.prl.folio.fichiers.StockageFichiers;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Objects;
import java.util.UUID;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/profil")
@Transactional
class AdminProfilController {

	private static final java.util.regex.Pattern TELEPHONE = java.util.regex.Pattern.compile("\\+?\\d[\\d\\s.-]{7,}\\d");

	record ProfilAdmin(@NotBlank(message = Contenu.OBLIGATOIRE) String nom,
			@NotBlank(message = Contenu.OBLIGATOIRE) String titre,
			@NotBlank(message = Contenu.OBLIGATOIRE) String accroche,
			@NotBlank(message = Contenu.OBLIGATOIRE) String ville,
			@NotBlank(message = Contenu.OBLIGATOIRE) @Email(message = "Adresse email invalide.") String email,
			@NotBlank(message = Contenu.OBLIGATOIRE) @Pattern(regexp = "https://\\S+", message = "Adresse https:// attendue.") String linkedin,
			@NotNull(message = "Choisissez une photo.") UUID photoId,
			Anglais.ProfilEn en) {
	}

	private final ProfilRepository profils;

	private final StockageFichiers stockage;

	AdminProfilController(ProfilRepository profils, StockageFichiers stockage) {
		this.profils = profils;
		this.stockage = stockage;
	}

	@GetMapping
	ProfilAdmin lire() {
		var p = profils.findById(1).orElseThrow();
		return new ProfilAdmin(p.nom, p.titre, p.accroche, p.ville, p.email, p.linkedin,
				p.photo == null ? null : p.photo.getId(), p.en);
	}

	@PutMapping
	ProfilAdmin modifier(@Valid @RequestBody ProfilAdmin s) {
		var champs = new LinkedHashMap<String, String>();
		champs.put("nom", s.nom());
		champs.put("titre", s.titre());
		champs.put("accroche", s.accroche());
		champs.put("ville", s.ville());
		champs.put("email", s.email());
		champs.put("linkedin", s.linkedin());
		var en = s.en() == null ? null : s.en().normaliser();
		if (en != null) {
			champs.put("en.titre", Objects.toString(en.titre(), ""));
			champs.put("en.accroche", Objects.toString(en.accroche(), ""));
			champs.put("en.ville", Objects.toString(en.ville(), ""));
		}
		champs.forEach((champ, valeur) -> {
			if (TELEPHONE.matcher(valeur).find()) {
				throw new ErreurSaisie(champ, "Le profil public ne doit pas contenir de numéro de téléphone.");
			}
		});
		var photo = stockage.trouver(s.photoId())
			.filter(f -> Contenu.IMAGES.contains(f.getTypeMime()))
			.orElseThrow(() -> new ErreurSaisie("photoId", "Photo inconnue : téléversez une image."));
		var p = profils.findById(1).orElseThrow();
		var ancienne = p.photo;
		p.nom = s.nom().strip();
		p.titre = s.titre().strip();
		p.accroche = s.accroche().strip();
		p.ville = s.ville().strip();
		p.email = s.email().strip();
		p.linkedin = s.linkedin().strip();
		p.photo = photo;
		if (s.en() != null) {
			p.en = en;
		}
		if (ancienne != null && !ancienne.getId().equals(photo.getId())) {
			stockage.supprimerOrphelins(List.of(ancienne.getId()));
		}
		return lire();
	}
}
