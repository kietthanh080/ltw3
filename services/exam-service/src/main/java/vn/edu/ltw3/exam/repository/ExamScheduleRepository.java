package vn.edu.ltw3.exam.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.edu.ltw3.exam.entity.ExamSchedule;
import vn.edu.ltw3.exam.entity.ExamScheduleStatus;

public interface ExamScheduleRepository extends JpaRepository<ExamSchedule, Long> {
    List<ExamSchedule> findByClassroomId(Long classroomId);
    List<ExamSchedule> findBySubjectId(Long subjectId);
    List<ExamSchedule> findByStatus(ExamScheduleStatus status);
}
