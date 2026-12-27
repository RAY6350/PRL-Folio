package gn.prl.folio.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;

class TotpTest {

	/** « 12345678901234567890 », la clé des exemples de la RFC 6238. */
	private static final String SECRET = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";

	private static Totp a(long seconde) {
		return new Totp(SECRET, Clock.fixed(Instant.ofEpochSecond(seconde), ZoneOffset.UTC));
	}

	@Test
	void codesDeLaRfc() {
		var cle = Totp.decoder(SECRET);
		assertThat(Totp.code(cle, 59 / 30)).isEqualTo("287082");
		assertThat(Totp.code(cle, 1111111109L / 30)).isEqualTo("081804");
	}

	@Test
	void unCodeSertUneSeuleFoisEtExpire() {
		var totp = a(59);
		assertThat(totp.accepter(null)).isFalse();
		assertThat(totp.accepter("000000")).isFalse();
		assertThat(totp.accepter("287 082")).isTrue();
		assertThat(totp.accepter("287082")).isFalse();
		assertThat(a(59 + 90).accepter("287082")).isFalse();
	}

	@Test
	void sansCleDesactiveEtCleInvalideRefusee() {
		assertThat(new Totp("", Clock.systemUTC()).accepter(null)).isTrue();
		assertThatThrownBy(() -> new Totp("ABC", Clock.systemUTC())).isInstanceOf(IllegalArgumentException.class);
		assertThatThrownBy(() -> new Totp("pas-une-cle!", Clock.systemUTC())).isInstanceOf(IllegalArgumentException.class);
	}

}
