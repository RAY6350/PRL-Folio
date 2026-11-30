package gn.prl.folio.contenu;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.util.List;

public record ArchitectureDto(List<String> etapes, @JsonInclude(JsonInclude.Include.NON_NULL) String note) {
}
