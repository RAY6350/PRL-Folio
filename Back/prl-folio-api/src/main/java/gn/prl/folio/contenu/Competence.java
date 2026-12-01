package gn.prl.folio.contenu;

import jakarta.persistence.Embeddable;

/** Une compétence d'un domaine et la façon dont elle est pratiquée : production, lab ou apprentissage. */
@Embeddable
public class Competence {

	public static final String STATUTS = "production|lab|apprentissage";

	public String texte;

	public String statut;

	protected Competence() {
	}

	public Competence(String texte, String statut) {
		this.texte = texte;
		this.statut = statut;
	}
}
