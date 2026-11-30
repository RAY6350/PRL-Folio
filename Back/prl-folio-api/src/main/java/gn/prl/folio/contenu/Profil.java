package gn.prl.folio.contenu;

import gn.prl.folio.fichiers.Fichier;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;

@Entity
class Profil {

	@Id
	Integer id;

	String nom;

	String titre;

	String accroche;

	String ville;

	String email;

	String linkedin;

	@ManyToOne
	@JoinColumn(name = "photo_id")
	Fichier photo;

	String photoAlt;

	@ManyToOne
	@JoinColumn(name = "cv_id")
	Fichier cv;
}
