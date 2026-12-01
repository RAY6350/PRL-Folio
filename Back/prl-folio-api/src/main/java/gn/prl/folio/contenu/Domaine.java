package gn.prl.folio.contenu;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.OrderColumn;
import java.util.ArrayList;
import java.util.List;

@Entity
public class Domaine {

	@Id
	public String id;

	public String titre;

	public String resume;

	public int ordre;


	@JdbcTypeCode(SqlTypes.JSON)
	public Anglais.DomaineEn en;

	@ElementCollection
	@CollectionTable(name = "competence", joinColumns = @JoinColumn(name = "domaine_id"))
	@OrderColumn(name = "ordre")
	public List<Competence> competences = new ArrayList<>();

	@ManyToMany
	@JoinTable(name = "preuve", joinColumns = @JoinColumn(name = "domaine_id"),
			inverseJoinColumns = @JoinColumn(name = "projet_id"))
	@OrderColumn(name = "ordre")
	public List<Projet> preuves = new ArrayList<>();
}
