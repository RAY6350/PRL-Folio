package gn.prl.folio.contenu;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.util.List;

// Comme types.ts : « lien », « statut » et « probleme » valent null s'il n'y en a pas, « architecture » est alors absente.
public record ProjetDto(String slug, String nom, String type, String statut, String resume, String probleme,
		String contexte, List<String> fonctionnalites, List<String> realisations, List<String> exploitation,
		List<String> stack, List<ExtraitDto> extraits, String lien, List<ImageDto> captures,
		@JsonInclude(JsonInclude.Include.NON_NULL) ArchitectureDto architecture) {

	public record ExtraitDto(String titre, String code) {
	}

	public static List<ExtraitDto> extraits(Projet p) {
		return p.extraits.stream().map(e -> new ExtraitDto(e.titre, e.code)).toList();
	}
}
