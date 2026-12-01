package gn.prl.folio.contenu;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.stream.Stream;

/**
 * Version anglaise du contenu, stockée en JSON (colonne « en ») à côté du français.
 * Tout est facultatif : un champ vide, ou une liste vide, retombe sur le français.
 * Listes « alignées » (competences, extraits, captures) : l'élément i traduit l'élément i du français,
 * dont il garde le reste (statut, code, image) ; les autres listes remplacent la liste française entière.
 */
public final class Anglais {

	public record ProfilEn(String titre, String accroche, String ville, String photoAlt) {
		public ProfilEn normaliser() {
			var n = new ProfilEn(texte(titre), texte(accroche), texte(ville), texte(photoAlt));
			return vide(n.titre, n.accroche, n.ville, n.photoAlt) ? null : n;
		}
	}

	public record DomaineEn(String titre, String resume, List<String> competences) {
		public DomaineEn normaliser() {
			var n = new DomaineEn(texte(titre), texte(resume), alignee(competences));
			return vide(n.titre, n.resume) && n.competences.isEmpty() ? null : n;
		}
	}

	public record ProjetEn(String nom, String resume, String probleme, String contexte, List<String> fonctionnalites,
			List<String> realisations, List<String> exploitation, List<String> architecture, String architectureNote,
			List<String> extraits, List<String> captures) {
		public ProjetEn normaliser() {
			var n = new ProjetEn(texte(nom), texte(resume), texte(probleme), texte(contexte), liste(fonctionnalites),
					liste(realisations), liste(exploitation), liste(architecture), texte(architectureNote),
					alignee(extraits), alignee(captures));
			return vide(n.nom, n.resume, n.probleme, n.contexte, n.architectureNote)
					&& Stream.of(n.fonctionnalites, n.realisations, n.exploitation, n.architecture, n.extraits, n.captures)
						.allMatch(List::isEmpty) ? null : n;
		}
	}

	public record EtapeEn(String titre, String organisation, String lieu, String periode, List<String> points) {
		public EtapeEn normaliser() {
			var n = new EtapeEn(texte(titre), texte(organisation), texte(lieu), texte(periode), liste(points));
			return vide(n.titre, n.organisation, n.lieu, n.periode) && n.points.isEmpty() ? null : n;
		}
	}

	/** Texte anglais s'il existe, sinon le français. */
	static String ou(String en, String fr) {
		return en == null || en.isBlank() ? fr : en;
	}

	/** Liste anglaise si elle n'est pas vide, sinon la française. */
	static List<String> ou(List<String> en, List<String> fr) {
		return List.copyOf(en == null || en.isEmpty() ? fr : en);
	}

	/** Élément i d'une liste alignée, sinon le français. */
	static String ou(List<String> en, int i, String fr) {
		return en != null && i < en.size() ? ou(en.get(i), fr) : fr;
	}

	private static String texte(String s) {
		return s == null || s.isBlank() ? null : s.strip();
	}

	private static boolean vide(String... textes) {
		return Stream.of(textes).allMatch(Objects::isNull);
	}

	private static List<String> liste(List<String> l) {
		return l == null ? List.of() : l.stream().map(Anglais::texte).filter(Objects::nonNull).toList();
	}

	/** Garde les positions (élément vide = ""), sans les vides en fin de liste. */
	private static List<String> alignee(List<String> l) {
		var r = new ArrayList<String>();
		for (var s : l == null ? List.<String>of() : l) {
			r.add(Objects.requireNonNullElse(texte(s), ""));
		}
		while (!r.isEmpty() && r.getLast().isEmpty()) {
			r.removeLast();
		}
		return List.copyOf(r);
	}

	private Anglais() {
	}
}
