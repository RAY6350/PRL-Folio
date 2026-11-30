package gn.prl.folio.admin;

/** Saisie refusée : répondue {@code {erreurs:{champ:message}}} avec le statut donné (400, ou 409 pour un doublon). */
public class ErreurSaisie extends RuntimeException {

	final int statut;

	final String champ;

	public ErreurSaisie(String champ, String message) {
		this(400, champ, message);
	}

	public ErreurSaisie(int statut, String champ, String message) {
		super(message, null, false, false);
		this.statut = statut;
		this.champ = champ;
	}
}
