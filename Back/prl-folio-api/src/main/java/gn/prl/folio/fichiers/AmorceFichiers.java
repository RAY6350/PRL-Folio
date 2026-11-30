package gn.prl.folio.fichiers;

import java.io.IOException;
import java.nio.file.Files;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.stereotype.Component;

/** Copie les fichiers de V2 (ressources amorce/*) dans FICHIERS_DIR/amorce/ s'ils manquent ; n'écrase jamais. */
@Component
class AmorceFichiers implements ApplicationRunner {

	private final StockageFichiers stockage;

	AmorceFichiers(StockageFichiers stockage) {
		this.stockage = stockage;
	}

	@Override
	public void run(ApplicationArguments args) throws IOException {
		var cible = stockage.dossier().resolve("amorce");
		Files.createDirectories(cible);
		for (var ressource : new PathMatchingResourcePatternResolver().getResources("classpath:amorce/*")) {
			var fichier = cible.resolve(ressource.getFilename());
			if (Files.notExists(fichier)) {
				try (var entree = ressource.getInputStream()) {
					Files.copy(entree, fichier);
				}
			}
		}
	}
}
