package vn.edu.ltw3.exam.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.edu.ltw3.exam.entity.AttemptStatus;
import vn.edu.ltw3.exam.entity.ExamAttempt;

public interface ExamAttemptRepository extends JpaRepository<ExamAttempt, Long> {
    List<ExamAttempt> findByStudentId(Long studentId);
    List<ExamAttempt> findByMockExamId(String mockExamId);
    List<ExamAttempt> findBySubjectId(Long subjectId);
    List<ExamAttempt> findByStatus(AttemptStatus status);
    long countByStudentIdAndScheduleId(Long studentId, Long scheduleId);
    Optional<ExamAttempt> findFirstByStudentIdAndMockExamIdAndStatusOrderByStartedAtDesc(
            Long studentId, String mockExamId, AttemptStatus status);
}
