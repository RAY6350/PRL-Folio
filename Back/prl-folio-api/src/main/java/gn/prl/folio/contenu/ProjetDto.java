package gn.prl.folio.contenu;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.util.List;

// Comme types.ts : « lien » vaut null s'il n'y en a pas, « architecture » est alors absente.
public record ProjetDto(String slug, String nom, String type, String resume, String contexte,
		List<String> realisations, List<String> exploitation, List<String> stack, String lien,
		List<ImageDto> captures, @JsonInclude(JsonInclude.Include.NON_NULL) ArchitectureDto architecture) {
}
