package gn.prl.folio.fichiers;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Optional;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class StockageFichiers {

	public record FichierLu(Path chemin, String typeMime, long taille) {
	}

	private final FichierRepository fichiers;
	private final Path dossier;

	StockageFichiers(FichierRepository fichiers, @Value("${fichiers.dir}") String dossier) {
		this.fichiers = fichiers;
		this.dossier = Path.of(dossier).toAbsolutePath().normalize();
	}

	Path dossier() {
		return dossier;
	}

	public Optional<FichierLu> lire(UUID id) {
		return fichiers.findById(id).flatMap(this::lire);
	}

	Optional<FichierLu> lire(Fichier f) {
		var chemin = dossier.resolve(f.getChemin()).normalize();
		// Jamais de lecture hors FICHIERS_DIR (« ../ », chemin absolu…).
		if (!chemin.startsWith(dossier) || !Files.isRegularFile(chemin)) {
			return Optional.empty();
		}
		try {
			return Optional.of(new FichierLu(chemin, f.getTypeMime(), Files.size(chemin)));
		}
		catch (IOException e) {
			return Optional.empty();
		}
	}

	@Transactional
	public Fichier enregistrer(byte[] contenu, String nomOrigine, String typeMime) {
		var id = UUID.randomUUID();
		try {
			Files.createDirectories(dossier);
			Files.write(dossier.resolve(id.toString()), contenu);
		}
		catch (IOException e) {
			throw new UncheckedIOException(e);
		}
		return fichiers.save(new Fichier(id, nomOrigine, typeMime, contenu.length, id.toString()));
	}
}
