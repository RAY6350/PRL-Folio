package gn.prl.folio.fichiers;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import java.util.UUID;

@Entity
public class Fichier {

	@Id
	private UUID id;

	private Integer largeur;

	private Integer hauteur;

	protected Fichier() {
	}

	public UUID getId() {
		return id;
	}

	public Integer getLargeur() {
		return largeur;
	}

	public Integer getHauteur() {
		return hauteur;
	}
}
