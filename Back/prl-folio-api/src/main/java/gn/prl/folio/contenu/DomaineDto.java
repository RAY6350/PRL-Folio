package gn.prl.folio.contenu;

import java.util.List;

public record DomaineDto(String id, String titre, String resume, List<CompetenceDto> competences, List<String> preuves) {

	/** statut : « production », « lab » ou « apprentissage ». */
	public record CompetenceDto(String texte, String statut) {
	}
}
