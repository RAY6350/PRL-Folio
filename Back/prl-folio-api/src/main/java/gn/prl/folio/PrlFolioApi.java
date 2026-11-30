package gn.prl.folio;

import java.time.Clock;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;

@SpringBootApplication
public class PrlFolioApi {

	public static void main(String[] args) {
		SpringApplication.run(PrlFolioApi.class, args);
	}

	/** Injectée pour que les tests puissent avancer le temps. */
	@Bean
	Clock horloge() {
		return Clock.systemUTC();
	}
}
