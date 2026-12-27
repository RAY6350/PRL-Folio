package gn.prl.folio.admin;

import java.nio.ByteBuffer;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.time.Clock;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Second facteur : codes à 6 chiffres toutes les 30 s (TOTP, RFC 6238), compatibles Microsoft Authenticator.
 * Sans ADMIN_TOTP_SECRET, le second facteur est désactivé.
 */
@Component
class Totp {

	private static final String BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

	private final byte[] cle;

	private final Clock horloge;

	/** Dernier pas de 30 s accepté : un code vu ne resert pas. Perdu au redémarrage (au pire 90 s de rejeu). */
	private long dernierPas;

	Totp(@Value("${admin.totp-secret:}") String secret, Clock horloge) {
		this.cle = secret.isBlank() ? null : decoder(secret.trim());
		this.horloge = horloge;
	}

	synchronized boolean accepter(String code) {
		if (cle == null) {
			return true;
		}
		var saisi = code == null ? "" : code.replace(" ", "");
		var pas = horloge.instant().getEpochSecond() / 30;
		// Un pas avant et après : tolère une horloge de téléphone décalée ou un code tapé à la dernière seconde.
		for (long p = pas - 1; p <= pas + 1; p++) {
			if (p > dernierPas && MessageDigest.isEqual(code(cle, p).getBytes(), saisi.getBytes())) {
				dernierPas = p;
				return true;
			}
		}
		return false;
	}

	static String code(byte[] cle, long pas) {
		try {
			var mac = Mac.getInstance("HmacSHA1");
			mac.init(new SecretKeySpec(cle, "HmacSHA1"));
			var h = mac.doFinal(ByteBuffer.allocate(8).putLong(pas).array());
			var entier = ByteBuffer.wrap(h, h[h.length - 1] & 0x0f, 4).getInt() & 0x7fffffff;
			return String.format("%06d", entier % 1_000_000);
		}
		catch (GeneralSecurityException e) {
			throw new IllegalStateException(e);
		}
	}

	/** Base32 (le format des clés d'authentification). Une clé invalide empêche le démarrage. */
	static byte[] decoder(String texte) {
		var propre = texte.toUpperCase().replace(" ", "").replace("=", "");
		var sortie = ByteBuffer.allocate(propre.length() * 5 / 8);
		int tampon = 0;
		int bits = 0;
		for (var c : propre.toCharArray()) {
			var v = BASE32.indexOf(c);
			if (v < 0) {
				throw new IllegalArgumentException("ADMIN_TOTP_SECRET : caractère hors base32.");
			}
			tampon = (tampon << 5) | v;
			bits += 5;
			if (bits >= 8) {
				bits -= 8;
				sortie.put((byte) (tampon >> bits));
			}
		}
		if (sortie.position() < 16) {
			throw new IllegalArgumentException("ADMIN_TOTP_SECRET : clé trop courte (26 caractères au moins).");
		}
		return sortie.array();
	}

}
