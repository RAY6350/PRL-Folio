package gn.prl.folio.stats;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Map;
import org.junit.jupiter.api.Test;

class LocalisationTest {

	@Test
	void villeEtPaysEnFrancais() {
		assertThat(Localisation.ville(Map.of("city", Map.of("names", Map.of("en", "Conakry")), "country", Map.of("iso_code", "GN"))))
			.isEqualTo("Conakry, Guinée");
		assertThat(Localisation.ville(Map.of("country", Map.of("iso_code", "FR")))).isEqualTo("France");
		assertThat(Localisation.ville(null)).isNull();
	}

	@Test
	void sansBaseNiAdresseValideRienNEstDevine() {
		var sansBase = new Localisation("dossier-absent");
		assertThat(sansBase.de("8.8.8.8")).isEqualTo(new Localisation.Lieu(null, null));
		assertThat(sansBase.de("exemple.test")).isEqualTo(new Localisation.Lieu(null, null));
	}

}
