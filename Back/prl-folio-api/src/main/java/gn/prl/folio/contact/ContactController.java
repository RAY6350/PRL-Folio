package gn.prl.folio.contact;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Clock;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.Map;
import java.util.TreeMap;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
class ContactController {

	private static final int MAX_PAR_HEURE = 5;

	private static final long DELAI_MIN_MS = 3000;

	/** {@code siteWeb} est un champ piège caché ; {@code ouvertDepuisMs} le temps passé sur le formulaire. */
	record DemandeContact(
			@NotBlank(message = "Indiquez votre nom.") @Size(max = 100, message = "100 caractères au maximum.") String nom,
			@NotBlank(message = "Indiquez votre adresse email.") @Email(message = "Adresse email invalide.") @Size(max = 200, message = "200 caractères au maximum.") String email,
			@Size(max = 150, message = "150 caractères au maximum.") String entreprise,
			@NotBlank(message = "Écrivez votre message.") @Size(min = 20, max = 3000, message = "Entre 20 et 3000 caractères.") String message,
			String siteWeb, Long ouvertDepuisMs) {
	}

	private final MessageRepository messages;

	private final LimiteurParIp limiteur;

	private final Clock horloge;

	ContactController(MessageRepository messages, LimiteurParIp limiteur, Clock horloge) {
		this.messages = messages;
		this.limiteur = limiteur;
		this.horloge = horloge;
	}

	@PostMapping("/api/contact")
	ResponseEntity<?> envoyer(@Valid @RequestBody DemandeContact d, HttpServletRequest requete) {
		// Robot probable : réponse vide comme pour un succès, rien d'enregistré ni de compté dans la limite.
		if ((d.siteWeb() != null && !d.siteWeb().isEmpty()) || d.ouvertDepuisMs() == null
				|| d.ouvertDepuisMs() < DELAI_MIN_MS) {
			return ResponseEntity.accepted().build();
		}
		if (!limiteur.autoriser(LimiteurParIp.ipDe(requete), "contact", MAX_PAR_HEURE, Duration.ofHours(1))) {
			return ResponseEntity.status(429)
				.body(Map.of("erreur", "Trop de messages envoyés. Réessayez dans une heure."));
		}
		var entreprise = d.entreprise() == null || d.entreprise().isBlank() ? null : d.entreprise().trim();
		messages.save(new Message(d.nom().trim(), d.email().trim(), entreprise, d.message(),
				OffsetDateTime.now(horloge)));
		return ResponseEntity.status(201).build();
	}

	/** 400 : un message par champ, pour l'afficher à côté du champ. */
	@ExceptionHandler(MethodArgumentNotValidException.class)
	ResponseEntity<Map<String, Map<String, String>>> invalide(MethodArgumentNotValidException e) {
		var erreurs = new TreeMap<String, String>();
		e.getBindingResult().getFieldErrors().forEach(f -> erreurs.putIfAbsent(f.getField(), f.getDefaultMessage()));
		return ResponseEntity.badRequest().body(Map.of("erreurs", erreurs));
	}
}
