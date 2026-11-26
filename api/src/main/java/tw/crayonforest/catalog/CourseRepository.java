package tw.crayonforest.catalog;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CourseRepository extends JpaRepository<Course, Long> {

    List<Course> findAllByOrderById();

    List<Course> findByPublishedTrueOrderById();

    boolean existsByTeacherId(Long teacherId);

    /**
     * 原子保留一個名額：只有還有空位時才 +1。
     * 回傳 1 代表搶到，0 代表額滿。多人同時報名也不會超賣。
     */
    @Modifying(clearAutomatically = true)
    @Query("update Course c set c.enrolled = c.enrolled + 1 where c.id = :id and c.enrolled < c.capacity")
    int reserveSeat(@Param("id") Long id);

    @Modifying(clearAutomatically = true)
    @Query("update Course c set c.enrolled = c.enrolled - 1 where c.id = :id and c.enrolled > 0")
    int releaseSeat(@Param("id") Long id);
}
