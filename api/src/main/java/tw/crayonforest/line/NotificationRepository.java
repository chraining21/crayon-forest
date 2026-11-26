package tw.crayonforest.line;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    boolean existsByEnrollmentIdAndKind(Long enrollmentId, String kind);

    List<Notification> findByEnrollmentId(Long enrollmentId);
}
