package tw.crayonforest.catalog;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

interface TeacherRepository extends JpaRepository<Teacher, Long> {
    List<Teacher> findAllByOrderById();
}

interface ClassroomInfoRepository extends JpaRepository<ClassroomInfo, Integer> {}
