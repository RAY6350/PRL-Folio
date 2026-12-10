package gn.prl.folio.stats;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDate;
import java.util.HexFormat;
import org.springframework.stereotype.Component;

/**
 * Empreinte d'un visiteur pour une journée : hachage de l'IP et du navigateur avec un sel aléatoire, gardé en mémoire
 * seulement et changé chaque jour. Le sel oublié, l'empreinte stockée ne permet plus de retrouver l'IP (on ne peut
 * pas non plus la deviner en essayant toutes les IP). Redémarrage de l'API : nouveau sel, le visiteur déjà compté ce
 * jour-là peut l'être une seconde fois.
 */
@Component
class EmpreinteVisiteur {

	private final SecureRandom alea = new SecureRandom();

	private LocalDate jourDuSel;

	private byte[] sel;

	synchronized String de(LocalDate jour, String ip, String agent) {
		if (!jour.equals(jourDuSel)) {
			jourDuSel = jour;
			sel = new byte[32];
			alea.nextBytes(sel);
		}
		try {
			var sha = MessageDigest.getInstance("SHA-256");
			sha.update(sel);
			sha.update((ip + "|" + agent).getBytes(StandardCharsets.UTF_8));
			return HexFormat.of().formatHex(sha.digest(), 0, 8);
		}
		catch (NoSuchAlgorithmException e) {
			throw new IllegalStateException(e);
		}
	}

}
