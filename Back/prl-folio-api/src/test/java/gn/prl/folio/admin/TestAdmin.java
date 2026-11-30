package gn.prl.folio.admin;

import io.zonky.test.db.AutoConfigureEmbeddedDatabase;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

/**
 * Contexte commun aux tests d'administration : sa propre base et son propre FICHIERS_DIR, pour que remplacer la
 * photo ou le CV d'amorce (qui deviennent orphelins et sont supprimés) ne touche pas les tests publics.
 */
@Target(ElementType.TYPE)
@Retention(RetentionPolicy.RUNTIME)
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
		properties = "fichiers.dir=${java.io.tmpdir}/prl-folio-test-admin")
@AutoConfigureEmbeddedDatabase
@ActiveProfiles("test")
public @interface TestAdmin {
}
