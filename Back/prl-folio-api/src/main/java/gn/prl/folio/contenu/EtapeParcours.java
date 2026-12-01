package gn.prl.folio.contenu;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;
import java.util.ArrayList;
import java.util.List;

@Entity
public class EtapeParcours {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	public Long id;

	public String categorie;

	public String titre;

	public String organisation;

	public String lieu;

	public String periode;

	public int ordre;

	@JdbcTypeCode(SqlTypes.JSON)
	public Anglais.EtapeEn en;

	@ElementCollection
	@CollectionTable(name = "etape_point", joinColumns = @JoinColumn(name = "etape_id"))
	@Column(name = "texte")
	@OrderColumn(name = "ordre")
	public List<String> points = new ArrayList<>();
}
