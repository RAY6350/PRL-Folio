package gn.prl.folio.contenu;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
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

	@ElementCollection
	@CollectionTable(name = "competence", joinColumns = @JoinColumn(name = "domaine_id"))
	@Column(name = "texte")
	@OrderColumn(name = "ordre")
	public List<String> competences = new ArrayList<>();

	@ManyToMany
	@JoinTable(name = "preuve", joinColumns = @JoinColumn(name = "domaine_id"),
			inverseJoinColumns = @JoinColumn(name = "projet_id"))
	@OrderColumn(name = "ordre")
	public List<Projet> preuves = new ArrayList<>();
}
