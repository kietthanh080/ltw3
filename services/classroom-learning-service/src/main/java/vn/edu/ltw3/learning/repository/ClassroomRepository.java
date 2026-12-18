package vn.edu.ltw3.learning.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.edu.ltw3.learning.entity.Classroom;

public interface ClassroomRepository extends JpaRepository<Classroom, Long> {
    List<Classroom> findBySubjectId(Long subjectId);
    List<Classroom> findByTeacherId(Long teacherId);
    Optional<Classroom> findByJoinCode(String joinCode);
    boolean existsByJoinCode(String joinCode);
}
