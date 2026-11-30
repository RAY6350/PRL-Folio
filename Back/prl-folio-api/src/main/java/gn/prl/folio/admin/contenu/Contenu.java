package gn.prl.folio.admin.contenu;

import java.util.Set;

/** Constantes partagées par les contrôleurs d'administration du contenu. */
final class Contenu {

	static final String OBLIGATOIRE = "Champ obligatoire.";

	/** Types acceptés pour une photo ou une capture. */
	static final Set<String> IMAGES = Set.of("image/webp", "image/png", "image/jpeg");

	private Contenu() {
	}
}
