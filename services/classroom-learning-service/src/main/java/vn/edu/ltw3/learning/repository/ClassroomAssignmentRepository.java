package vn.edu.ltw3.learning.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.edu.ltw3.learning.entity.ClassroomAssignment;

public interface ClassroomAssignmentRepository extends JpaRepository<ClassroomAssignment, Long> {
    List<ClassroomAssignment> findByClassroomId(Long classroomId);
    List<ClassroomAssignment> findBySectionId(Long sectionId);
}
