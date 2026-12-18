package vn.edu.ltw3.learning.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.edu.ltw3.learning.entity.ClassSchedule;
import vn.edu.ltw3.learning.entity.ScheduleStatus;

public interface ClassScheduleRepository extends JpaRepository<ClassSchedule, Long> {
    List<ClassSchedule> findByClassroomIdOrderByScheduleDateAscStartTimeAsc(Long classroomId);
    List<ClassSchedule> findByStatus(ScheduleStatus status);
}
