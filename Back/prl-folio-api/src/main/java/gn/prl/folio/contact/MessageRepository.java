package gn.prl.folio.contact;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MessageRepository extends JpaRepository<Message, Long> {

	List<Message> findAllByOrderByRecuLeDescIdDesc();

	List<Message> findByLuFalseOrderByRecuLeDescIdDesc();
}
