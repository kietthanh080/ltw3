package vn.edu.ltw3.exam.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.edu.ltw3.exam.entity.UserWrongQuestion;

public interface UserWrongQuestionRepository extends JpaRepository<UserWrongQuestion, Long> {
    List<UserWrongQuestion> findByStudentId(Long studentId);
    List<UserWrongQuestion> findByStudentIdAndSubjectId(Long studentId, Long subjectId);
    Optional<UserWrongQuestion> findByStudentIdAndQuestionId(Long studentId, String questionId);
    List<UserWrongQuestion> findByStudentIdAndSubjectIdOrderByWrongCountDescLastWrongAtDesc(
            Long studentId, Long subjectId);
}
