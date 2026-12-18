package vn.edu.ltw3.learning.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.edu.ltw3.learning.entity.Section;

public interface SectionRepository extends JpaRepository<Section, Long> {
    List<Section> findByClassroomIdOrderByOrderIndexAsc(Long classroomId);
}
