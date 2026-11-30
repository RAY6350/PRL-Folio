package gn.prl.folio.contenu;

import gn.prl.folio.fichiers.Fichier;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Embeddable;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OrderColumn;
import java.util.ArrayList;
import java.util.List;

@Entity
class Projet {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	Long id;

	String slug;

	String nom;

	String type;

	String resume;

	String contexte;

	String lien;

	String architectureNote;

	int ordre;

	boolean publie;

	@ElementCollection
	@CollectionTable(name = "projet_realisation", joinColumns = @JoinColumn(name = "projet_id"))
	@Column(name = "texte")
	@OrderColumn(name = "ordre")
	List<String> realisations = new ArrayList<>();

	@ElementCollection
	@CollectionTable(name = "projet_exploitation", joinColumns = @JoinColumn(name = "projet_id"))
	@Column(name = "texte")
	@OrderColumn(name = "ordre")
	List<String> exploitation = new ArrayList<>();

	@ElementCollection
	@CollectionTable(name = "projet_stack", joinColumns = @JoinColumn(name = "projet_id"))
	@Column(name = "texte")
	@OrderColumn(name = "ordre")
	List<String> stack = new ArrayList<>();

	// Étapes du schéma de déploiement, de haut en bas.
	@ElementCollection
	@CollectionTable(name = "projet_architecture", joinColumns = @JoinColumn(name = "projet_id"))
	@Column(name = "texte")
	@OrderColumn(name = "ordre")
	List<String> architecture = new ArrayList<>();

	@ElementCollection
	@CollectionTable(name = "capture", joinColumns = @JoinColumn(name = "projet_id"))
	@OrderColumn(name = "ordre")
	List<Capture> captures = new ArrayList<>();

	@Embeddable
	static class Capture {

		@ManyToOne(optional = false)
		@JoinColumn(name = "fichier_id")
		Fichier fichier;

		String alt;
	}
}
