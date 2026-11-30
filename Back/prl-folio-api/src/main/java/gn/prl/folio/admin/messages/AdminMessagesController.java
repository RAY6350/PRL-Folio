package gn.prl.folio.admin.messages;

import gn.prl.folio.contact.Message;
import gn.prl.folio.contact.MessageRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/admin/messages")
@Transactional
class AdminMessagesController {

	/** « texte » est brut : le front l'affiche comme du texte, jamais comme du HTML. */
	record MessageAdmin(Long id, String nom, String email, String entreprise, String texte, OffsetDateTime recuLe,
			boolean lu) {
	}

	record Lecture(@NotNull(message = "Indiquez lu : true ou false.") Boolean lu) {
	}

	private final MessageRepository messages;

	AdminMessagesController(MessageRepository messages) {
		this.messages = messages;
	}

	/** Du plus récent au plus ancien ; {@code ?nonLus=true} : seulement les non lus. */
	@GetMapping
	List<MessageAdmin> liste(@RequestParam(defaultValue = "false") boolean nonLus) {
		return (nonLus ? messages.findByLuFalseOrderByRecuLeDescIdDesc() : messages.findAllByOrderByRecuLeDescIdDesc())
			.stream()
			.map(m -> new MessageAdmin(m.getId(), m.getNom(), m.getEmail(), m.getEntreprise(), m.getTexte(),
					m.getRecuLe(), m.isLu()))
			.toList();
	}

	@PutMapping("/{id}/lu")
	ResponseEntity<Void> marquer(@PathVariable Long id, @Valid @RequestBody Lecture lecture) {
		trouver(id).setLu(lecture.lu());
		return ResponseEntity.noContent().build();
	}

	@DeleteMapping("/{id}")
	ResponseEntity<Void> supprimer(@PathVariable Long id) {
		messages.delete(trouver(id));
		return ResponseEntity.noContent().build();
	}

	private Message trouver(Long id) {
		return messages.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
	}
}
