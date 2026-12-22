package vn.edu.ltw3.learning.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.edu.ltw3.learning.entity.Lesson;

public interface LessonRepository extends JpaRepository<Lesson, Long> {
    List<Lesson> findBySectionIdOrderByOrderIndexAsc(Long sectionId);
    List<Lesson> findBySectionIdInOrderByOrderIndexAsc(List<Long> sectionIds);
}
