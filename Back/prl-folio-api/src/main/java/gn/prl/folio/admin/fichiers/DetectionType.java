package gn.prl.folio.admin.fichiers;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Optional;
import javax.imageio.ImageIO;
import javax.imageio.stream.MemoryCacheImageInputStream;

/** Type d'un fichier d'après ses premiers octets, jamais d'après son nom ni le Content-Type annoncé. */
public final class DetectionType {

	public record Dimensions(int largeur, int hauteur) {
	}

	private DetectionType() {
	}

	/** image/webp, image/png, image/jpeg ou application/pdf ; rien d'autre (SVG, HTML, GIF… refusés). */
	public static Optional<String> detecter(byte[] debut) {
		if (commencePar(debut, 0, "RIFF") && commencePar(debut, 8, "WEBP")) {
			return Optional.of("image/webp");
		}
		if (commencePar(debut, 0, (byte) 0x89, (byte) 'P', (byte) 'N', (byte) 'G')) {
			return Optional.of("image/png");
		}
		if (commencePar(debut, 0, (byte) 0xFF, (byte) 0xD8, (byte) 0xFF)) {
			return Optional.of("image/jpeg");
		}
		if (commencePar(debut, 0, "%PDF-")) {
			return Optional.of("application/pdf");
		}
		return Optional.empty();
	}

	/** Dimensions lues dans l'en-tête, sans décoder l'image ; vide si l'en-tête est illisible. */
	public static Optional<Dimensions> dimensions(byte[] contenu, String type) {
		return "image/webp".equals(type) ? webp(contenu) : imageIO(contenu);
	}

	/** Premier segment après « RIFF....WEBP » (octet 12), données à partir de l'octet 20. */
	private static Optional<Dimensions> webp(byte[] b) {
		if (commencePar(b, 12, "VP8 ") && b.length >= 30
				&& commencePar(b, 23, (byte) 0x9D, (byte) 0x01, (byte) 0x2A)) {
			// Avec perte : largeur et hauteur sur 14 bits (octets 26-29).
			return dimensions(le(b, 26, 2) & 0x3FFF, le(b, 28, 2) & 0x3FFF);
		}
		if (commencePar(b, 12, "VP8L") && b.length >= 25 && b[20] == 0x2F) {
			// Sans perte : 14 bits largeur - 1, puis 14 bits hauteur - 1 (octets 21-24).
			var bits = le(b, 21, 4);
			return dimensions((bits & 0x3FFF) + 1, ((bits >> 14) & 0x3FFF) + 1);
		}
		if (commencePar(b, 12, "VP8X") && b.length >= 30) {
			// Étendu : largeur - 1 et hauteur - 1 sur 24 bits (octets 24-29).
			return dimensions(le(b, 24, 3) + 1, le(b, 27, 3) + 1);
		}
		return Optional.empty();
	}

	private static Optional<Dimensions> imageIO(byte[] contenu) {
		// Cache mémoire : ImageIO n'écrit aucun fichier temporaire.
		try (var entree = new MemoryCacheImageInputStream(new ByteArrayInputStream(contenu))) {
			var lecteurs = ImageIO.getImageReaders(entree);
			if (!lecteurs.hasNext()) {
				return Optional.empty();
			}
			var lecteur = lecteurs.next();
			try {
				lecteur.setInput(entree);
				return dimensions(lecteur.getWidth(0), lecteur.getHeight(0));
			}
			finally {
				lecteur.dispose();
			}
		}
		catch (IOException | RuntimeException e) {
			return Optional.empty();
		}
	}

	private static Optional<Dimensions> dimensions(int largeur, int hauteur) {
		return largeur > 0 && hauteur > 0 ? Optional.of(new Dimensions(largeur, hauteur)) : Optional.empty();
	}

	/** Entier non signé petit-boutiste de « n » octets à partir de « i ». */
	private static int le(byte[] b, int i, int n) {
		int v = 0;
		for (int k = n - 1; k >= 0; k--) {
			v = (v << 8) | (b[i + k] & 0xFF);
		}
		return v;
	}

	private static boolean commencePar(byte[] b, int i, String ascii) {
		return commencePar(b, i, ascii.getBytes(StandardCharsets.US_ASCII));
	}

	private static boolean commencePar(byte[] b, int i, byte... attendu) {
		return b.length >= i + attendu.length && Arrays.equals(b, i, i + attendu.length, attendu, 0, attendu.length);
	}
}
