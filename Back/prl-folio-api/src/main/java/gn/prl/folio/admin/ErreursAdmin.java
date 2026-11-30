package gn.prl.folio.admin;

import java.util.Map;
import java.util.TreeMap;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

/**
 * Erreurs de saisie au format {@code {erreurs:{champ:message}}}, comme le formulaire de contact. Sans filtre de
 * paquet : le dépassement de taille survient avant que la requête soit attribuée à un contrôleur.
 */
@RestControllerAdvice
class ErreursAdmin {

	@ExceptionHandler(ErreurSaisie.class)
	ResponseEntity<?> saisie(ErreurSaisie e) {
		return erreur(e.statut, e.champ, e.getMessage());
	}

	@ExceptionHandler(MethodArgumentNotValidException.class)
	ResponseEntity<?> invalide(MethodArgumentNotValidException e) {
		var erreurs = new TreeMap<String, String>();
		e.getBindingResult().getFieldErrors().forEach(f -> erreurs.putIfAbsent(f.getField(), f.getDefaultMessage()));
		return ResponseEntity.badRequest().body(Map.of("erreurs", erreurs));
	}

	@ExceptionHandler(MethodArgumentTypeMismatchException.class)
	ResponseEntity<?> typeInvalide(MethodArgumentTypeMismatchException e) {
		return erreur(400, e.getName(), "Valeur invalide.");
	}

	@ExceptionHandler(MaxUploadSizeExceededException.class)
	ResponseEntity<?> tropGros() {
		return erreur(413, "fichier", "Le fichier dépasse 5 Mo.");
	}

	private static ResponseEntity<?> erreur(int statut, String champ, String message) {
		return ResponseEntity.status(statut).body(Map.of("erreurs", Map.of(champ, message)));
	}
}
