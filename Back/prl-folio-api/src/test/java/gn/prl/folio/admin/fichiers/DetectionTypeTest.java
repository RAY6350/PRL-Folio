package gn.prl.folio.admin.fichiers;

import static org.assertj.core.api.Assertions.assertThat;

import gn.prl.folio.admin.fichiers.DetectionType.Dimensions;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;
import java.util.Optional;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.Test;

class DetectionTypeTest {

	/** Conteneur RIFF/WEBP minimal : un seul segment « type » (4 caractères) et ses données. */
	static byte[] webp(String type, byte[] donnees) {
		var b = ByteBuffer.allocate(20 + donnees.length).order(ByteOrder.LITTLE_ENDIAN);
		b.put("RIFF".getBytes(StandardCharsets.US_ASCII)).putInt(12 + donnees.length);
		b.put("WEBP".getBytes(StandardCharsets.US_ASCII)).put(type.getBytes(StandardCharsets.US_ASCII));
		b.putInt(donnees.length).put(donnees);
		return b.array();
	}

	/** WebP avec perte : en-tête de trame, code de début 9D 01 2A, largeur et hauteur sur 14 bits. */
	static byte[] webpVp8(int largeur, int hauteur) {
		var d = ByteBuffer.allocate(10).order(ByteOrder.LITTLE_ENDIAN);
		d.put(new byte[] { 0x10, 0x02, 0x00, (byte) 0x9D, 0x01, 0x2A });
		d.putShort((short) largeur).putShort((short) hauteur);
		return webp("VP8 ", d.array());
	}

	static byte[] webpVp8l(int largeur, int hauteur) {
		var d = ByteBuffer.allocate(5).order(ByteOrder.LITTLE_ENDIAN);
		d.put((byte) 0x2F).putInt((largeur - 1) | (hauteur - 1) << 14);
		return webp("VP8L", d.array());
	}

	static byte[] webpVp8x(int largeur, int hauteur) {
		var d = new byte[10];
		for (int i = 0; i < 3; i++) {
			d[4 + i] = (byte) ((largeur - 1) >> (8 * i));
			d[7 + i] = (byte) ((hauteur - 1) >> (8 * i));
		}
		return webp("VP8X", d);
	}

	static byte[] image(String format, int largeur, int hauteur) throws Exception {
		var sortie = new ByteArrayOutputStream();
		ImageIO.write(new BufferedImage(largeur, hauteur, BufferedImage.TYPE_INT_RGB), format, sortie);
		return sortie.toByteArray();
	}

	@Test
	void typesReconnusParLesPremiersOctets() throws Exception {
		assertThat(DetectionType.detecter(webpVp8(1, 1))).hasValue("image/webp");
		assertThat(DetectionType.detecter(image("png", 1, 1))).hasValue("image/png");
		assertThat(DetectionType.detecter(image("jpg", 1, 1))).hasValue("image/jpeg");
		assertThat(DetectionType.detecter("%PDF-1.7\n".getBytes())).hasValue("application/pdf");
	}

	@Test
	void toutLeResteRefuse() throws Exception {
		assertThat(DetectionType.detecter("<html><body></body></html>".getBytes())).isEmpty();
		assertThat(DetectionType.detecter("<svg xmlns=\"http://www.w3.org/2000/svg\"/>".getBytes())).isEmpty();
		assertThat(DetectionType.detecter(image("gif", 1, 1))).isEmpty();
		assertThat(DetectionType.detecter("RIFF....AVI LIST".getBytes())).isEmpty();
		assertThat(DetectionType.detecter(new byte[] { (byte) 0xFF, (byte) 0xD8 })).isEmpty();
		assertThat(DetectionType.detecter(new byte[0])).isEmpty();
	}

	@Test
	void dimensionsWebpAvecPerte() {
		assertThat(DetectionType.dimensions(webpVp8(1440, 900), "image/webp")).hasValue(new Dimensions(1440, 900));
	}

	@Test
	void dimensionsWebpSansPerte() {
		assertThat(DetectionType.dimensions(webpVp8l(480, 16383), "image/webp"))
			.hasValue(new Dimensions(480, 16383));
	}

	@Test
	void dimensionsWebpEtendu() {
		assertThat(DetectionType.dimensions(webpVp8x(70000, 3), "image/webp")).hasValue(new Dimensions(70000, 3));
	}

	@Test
	void dimensionsPngEtJpeg() throws Exception {
		assertThat(DetectionType.dimensions(image("png", 3, 2), "image/png")).hasValue(new Dimensions(3, 2));
		assertThat(DetectionType.dimensions(image("jpg", 5, 4), "image/jpeg")).hasValue(new Dimensions(5, 4));
	}

	@Test
	void imageIllisible() {
		assertThat(DetectionType.dimensions(webp("VP8 ", new byte[3]), "image/webp")).isEmpty();
		assertThat(DetectionType.dimensions(webp("ALPH", new byte[10]), "image/webp")).isEmpty();
		assertThat(DetectionType.dimensions(new byte[] { (byte) 0x89, 'P', 'N', 'G', 0, 0 }, "image/png"))
			.isEqualTo(Optional.empty());
	}
}
