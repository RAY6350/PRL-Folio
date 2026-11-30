package gn.prl.folio.contenu;

import java.util.List;

public record DomaineDto(String id, String titre, String resume, List<String> competences, List<String> preuves) {
}
