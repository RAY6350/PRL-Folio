package gn.prl.folio.contenu;

import gn.prl.folio.fichiers.Fichier;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;

@Entity
public class Profil {

	@Id
	public Integer id;

	public String nom;

	public String titre;

	public String accroche;

	public String ville;

	public String email;

	public String linkedin;

	@ManyToOne
	@JoinColumn(name = "photo_id")
	public Fichier photo;

	public String photoAlt;

	@ManyToOne
	@JoinColumn(name = "cv_id")
	public Fichier cv;


	@JdbcTypeCode(SqlTypes.JSON)
	public Anglais.ProfilEn en;

	@ManyToOne
	@JoinColumn(name = "cv_en_id")
	public Fichier cvEn;
}
