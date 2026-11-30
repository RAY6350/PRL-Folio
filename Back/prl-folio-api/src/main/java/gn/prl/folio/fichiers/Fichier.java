package gn.prl.folio.fichiers;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import java.time.Instant;
import java.util.UUID;

@Entity
public class Fichier {

	@Id
	private UUID id;

	private String nomOrigine;

	private String typeMime;

	private long taille;

	/** Relatif à FICHIERS_DIR. */
	private String chemin;

	private Integer largeur;

	private Integer hauteur;

	private Instant creeLe;

	protected Fichier() {
	}

	Fichier(UUID id, String nomOrigine, String typeMime, long taille, String chemin, Integer largeur,
			Integer hauteur) {
		this.id = id;
		this.largeur = largeur;
		this.hauteur = hauteur;
		this.nomOrigine = nomOrigine;
		this.typeMime = typeMime;
		this.taille = taille;
		this.chemin = chemin;
		this.creeLe = Instant.now();
	}

	public UUID getId() {
		return id;
	}

	public String getNomOrigine() {
		return nomOrigine;
	}

	public String getTypeMime() {
		return typeMime;
	}

	public long getTaille() {
		return taille;
	}

	public String getChemin() {
		return chemin;
	}

	public Integer getLargeur() {
		return largeur;
	}

	public Integer getHauteur() {
		return hauteur;
	}
}
