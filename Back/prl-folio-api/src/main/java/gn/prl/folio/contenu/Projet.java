package gn.prl.folio.contenu;

import gn.prl.folio.fichiers.Fichier;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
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
public class Projet {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	public Long id;

	public String slug;

	public String nom;

	public String type;

	public String resume;

	public String contexte;

	public String lien;

	public String architectureNote;

	/** en-ligne, en-developpement ou interne ; null pour un lab. */
	public String statut;

	public String probleme;

	@JdbcTypeCode(SqlTypes.JSON)
	public Anglais.ProjetEn en;

	public int ordre;

	public boolean publie;

	@ElementCollection
	@CollectionTable(name = "projet_realisation", joinColumns = @JoinColumn(name = "projet_id"))
	@Column(name = "texte")
	@OrderColumn(name = "ordre")
	public List<String> realisations = new ArrayList<>();

	@ElementCollection
	@CollectionTable(name = "projet_exploitation", joinColumns = @JoinColumn(name = "projet_id"))
	@Column(name = "texte")
	@OrderColumn(name = "ordre")
	public List<String> exploitation = new ArrayList<>();

	@ElementCollection
	@CollectionTable(name = "projet_stack", joinColumns = @JoinColumn(name = "projet_id"))
	@Column(name = "texte")
	@OrderColumn(name = "ordre")
	public List<String> stack = new ArrayList<>();

	// Étapes du schéma de déploiement, de haut en bas.
	@ElementCollection
	@CollectionTable(name = "projet_architecture", joinColumns = @JoinColumn(name = "projet_id"))
	@Column(name = "texte")
	@OrderColumn(name = "ordre")
	public List<String> architecture = new ArrayList<>();

	@ElementCollection
	@CollectionTable(name = "projet_fonctionnalite", joinColumns = @JoinColumn(name = "projet_id"))
	@Column(name = "texte")
	@OrderColumn(name = "ordre")
	public List<String> fonctionnalites = new ArrayList<>();

	// Extraits de configuration (labs), affichés en blocs de code.
	@ElementCollection
	@CollectionTable(name = "projet_extrait", joinColumns = @JoinColumn(name = "projet_id"))
	@OrderColumn(name = "ordre")
	public List<Extrait> extraits = new ArrayList<>();

	@ElementCollection
	@CollectionTable(name = "capture", joinColumns = @JoinColumn(name = "projet_id"))
	@OrderColumn(name = "ordre")
	public List<Capture> captures = new ArrayList<>();

	@Embeddable
	public static class Capture {

		@ManyToOne(optional = false)
		@JoinColumn(name = "fichier_id")
		public Fichier fichier;

		public String alt;
	}

	@Embeddable
	public static class Extrait {
		public String titre;

		public String code;
	}
}
