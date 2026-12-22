package vn.edu.ltw3.learning.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.edu.ltw3.learning.entity.LessonProgress;

public interface LessonProgressRepository extends JpaRepository<LessonProgress, Long> {
    List<LessonProgress> findByStudentId(Long studentId);
    List<LessonProgress> findByLessonId(Long lessonId);
    Optional<LessonProgress> findByStudentIdAndLessonId(Long studentId, Long lessonId);
    long countByStudentIdAndLessonIdInAndIsCompletedTrue(Long studentId, List<Long> lessonIds);
}
