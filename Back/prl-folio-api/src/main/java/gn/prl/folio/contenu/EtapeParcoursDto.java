package gn.prl.folio.contenu;

import java.util.List;

public record EtapeParcoursDto(String categorie, String titre, String organisation, String lieu, String periode,
		List<String> points) {
}
