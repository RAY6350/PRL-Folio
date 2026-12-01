package gn.prl.folio.fichiers;

import jakarta.persistence.EntityManager;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Collection;
import java.util.Optional;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

@Service
public class StockageFichiers {

	public record FichierLu(Path chemin, String typeMime, long taille) {
	}

	private final FichierRepository fichiers;
	private final JdbcTemplate jdbc;
	private final EntityManager em;
	private final Path dossier;
	/** Chemin réel de FICHIERS_DIR (liens résolus), calculé une fois. */
	private final Path base;

	StockageFichiers(FichierRepository fichiers, JdbcTemplate jdbc, EntityManager em,
			@Value("${fichiers.dir}") String dossier) throws IOException {
		this.fichiers = fichiers;
		this.jdbc = jdbc;
		this.em = em;
		this.dossier = Path.of(dossier).toAbsolutePath().normalize();
		Files.createDirectories(this.dossier);
		this.base = this.dossier.toRealPath();
	}

	Path dossier() {
		return dossier;
	}

	public Optional<Fichier> trouver(UUID id) {
		return fichiers.findById(id);
	}

	public Optional<FichierLu> lire(UUID id) {
		return fichiers.findById(id).flatMap(this::lire);
	}

	Optional<FichierLu> lire(Fichier f) {
		return resoudre(f.getChemin()).flatMap(chemin -> {
			try {
				return Optional.of(new FichierLu(chemin, f.getTypeMime(), Files.size(chemin)));
			}
			catch (IOException e) {
				return Optional.empty();
			}
		});
	}

	/** Jamais hors FICHIERS_DIR (« ../ », chemin absolu, lien symbolique…). */
	private Optional<Path> resoudre(String chemin) {
		try {
			var reel = dossier.resolve(chemin).toRealPath();
			return reel.startsWith(base) && Files.isRegularFile(reel) ? Optional.of(reel) : Optional.empty();
		}
		catch (IOException | RuntimeException e) {
			return Optional.empty();
		}
	}

	/**
	 * Fichier temporaire, puis ligne insérée, puis déplacement atomique : ni ligne sans fichier, ni fichier final
	 * sans ligne (il est retiré si la transaction appelante échoue ensuite).
	 */
	@Transactional
	public Fichier enregistrer(byte[] contenu, String nomOrigine, String typeMime, Integer largeur, Integer hauteur) {
		var id = UUID.randomUUID();
		var cible = dossier.resolve(id.toString());
		Path temporaire = null;
		try {
			temporaire = Files.createTempFile(dossier, ".televersement-", ".tmp");
			Files.write(temporaire, contenu);
			var fichier = fichiers.saveAndFlush(
					new Fichier(id, nomOrigine, typeMime, contenu.length, id.toString(), largeur, hauteur));
			Files.move(temporaire, cible, StandardCopyOption.ATOMIC_MOVE);
			apresTransaction(false, cible);
			return fichier;
		}
		catch (IOException e) {
			throw new UncheckedIOException(e);
		}
		finally {
			supprimer(temporaire);
		}
	}

	/**
	 * Parmi « ids », supprime les fichiers qu'aucune capture ni le profil (photo, CV) ne référence plus : la ligne
	 * tout de suite, le fichier sur disque une fois la transaction validée.
	 */
	@Transactional(propagation = Propagation.MANDATORY)
	public void supprimerOrphelins(Collection<UUID> ids) {
		em.flush();
		for (var id : ids) {
			jdbc.query("""
					delete from fichier f where f.id = ?
					and not exists (select 1 from capture c where c.fichier_id = f.id)
					and not exists (select 1 from profil p where p.photo_id = f.id or p.cv_id = f.id or p.cv_en_id = f.id)
					returning chemin""", r -> {
				resoudre(r.getString(1)).ifPresent(chemin -> apresTransaction(true, chemin));
			}, id);
		}
	}

	/** Supprime « chemin » à la fin de la transaction : si elle est validée (siValidee), sinon si elle échoue. */
	private static void apresTransaction(boolean siValidee, Path chemin) {
		TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
			@Override
			public void afterCompletion(int statut) {
				if ((statut == STATUS_COMMITTED) == siValidee) {
					supprimer(chemin);
				}
			}
		});
	}

	private static void supprimer(Path chemin) {
		try {
			if (chemin != null) {
				Files.deleteIfExists(chemin);
			}
		}
		catch (IOException e) {
			// ponytail: fichier laissé sur disque sans ligne, sans effet sur le site ; à purger à la main si besoin.
		}
	}
}
