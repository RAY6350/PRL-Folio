package gn.prl.folio.stats;

import com.maxmind.db.Reader;
import java.io.IOException;
import java.net.InetAddress;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;
import java.util.Locale;
import java.util.regex.Pattern;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Ville et réseau approximatifs d'une adresse, d'après les bases DB-IP « lite » (CC BY 4.0) placées dans l'image à sa
 * construction. Base absente ou adresse inconnue : null, la visite est comptée sans lieu.
 */
@Component
class Localisation {

	record Lieu(String ville, String reseau) {
	}

	/** Seulement une adresse écrite en chiffres : getByName chercherait un nom dans le DNS. */
	private static final Pattern ADRESSE = Pattern.compile("(\\d{1,3}\\.){3}\\d{1,3}|[0-9a-fA-F:.]*:[0-9a-fA-F:.]*");

	private final Reader villes;

	private final Reader reseaux;

	Localisation(@Value("${app.geo-dir:geo}") String dossier) {
		villes = ouvrir(Path.of(dossier, "city.mmdb"));
		reseaux = ouvrir(Path.of(dossier, "asn.mmdb"));
	}

	Lieu de(String ip) {
		var reseau = chercher(reseaux, ip);
		return new Lieu(ville(chercher(villes, ip)),
				reseau != null && reseau.get("autonomous_system_organization") instanceof String nom ? nom : null);
	}

	/** « Conakry, Guinée » ; le pays seul si la ville est inconnue. */
	static String ville(Map<?, ?> fiche) {
		if (fiche == null || !(fiche.get("country") instanceof Map<?, ?> pays)) {
			return null;
		}
		var code = pays.get("iso_code");
		var nomPays = code instanceof String c ? Locale.of("", c).getDisplayCountry(Locale.FRENCH) : null;
		var nomVille = fiche.get("city") instanceof Map<?, ?> ville && ville.get("names") instanceof Map<?, ?> noms
				&& noms.get("en") instanceof String en ? en : null;
		return nomVille == null ? nomPays : nomPays == null ? nomVille : nomVille + ", " + nomPays;
	}

	private static Reader ouvrir(Path base) {
		if (!Files.isReadable(base)) {
			return null;
		}
		try {
			return new Reader(base.toFile());
		}
		catch (IOException e) {
			LoggerFactory.getLogger(Localisation.class).warn("Base de localisation illisible : {}", base, e);
			return null;
		}
	}

	private static Map<?, ?> chercher(Reader base, String ip) {
		if (base == null || ip == null || !ADRESSE.matcher(ip).matches()) {
			return null;
		}
		try {
			return base.get(InetAddress.getByName(ip), Map.class);
		}
		catch (IOException | RuntimeException e) {
			return null;
		}
	}

}
