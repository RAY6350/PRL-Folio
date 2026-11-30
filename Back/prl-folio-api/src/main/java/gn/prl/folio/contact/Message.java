package gn.prl.folio.contact;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import java.time.OffsetDateTime;

/** Message du formulaire de contact. Aucune IP. */
@Entity
public class Message {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	private String nom;

	private String email;

	private String entreprise;

	/** Stocké brut : l'échappement HTML se fait à l'affichage. */
	private String texte;

	private OffsetDateTime recuLe;

	private boolean lu;

	protected Message() {
	}

	Message(String nom, String email, String entreprise, String texte, OffsetDateTime recuLe) {
		this.nom = nom;
		this.email = email;
		this.entreprise = entreprise;
		this.texte = texte;
		this.recuLe = recuLe;
	}

	public Long getId() {
		return id;
	}

	public String getNom() {
		return nom;
	}

	public String getEmail() {
		return email;
	}

	public String getEntreprise() {
		return entreprise;
	}

	public String getTexte() {
		return texte;
	}

	public OffsetDateTime getRecuLe() {
		return recuLe;
	}

	public boolean isLu() {
		return lu;
	}

	public void setLu(boolean lu) {
		this.lu = lu;
	}
}
