package gn.prl.folio.admin;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;

@Entity
class Admin {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	Long id;

	String email;

	String motDePasseHash;

	protected Admin() {
	}

	Admin(String email, String motDePasseHash) {
		this.email = email;
		this.motDePasseHash = motDePasseHash;
	}
}
