package tw.crayonforest.enrollment;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EnrollmentRepository extends JpaRepository<Enrollment, Long> {

    Optional<Enrollment> findByToken(String token);

    Optional<Enrollment> findByLineBindCode(String code);

    boolean existsByLineBindCode(String code);

    List<Enrollment> findAllByOrderByIdDesc();

    List<Enrollment> findByStatusOrderByIdDesc(EnrollmentStatus status);

    List<Enrollment> findByStatusAndDueAtBefore(EnrollmentStatus status, Instant now);
}
