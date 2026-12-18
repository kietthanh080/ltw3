package vn.edu.ltw3.exam.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.edu.ltw3.exam.entity.UserWrongQuestion;

public interface UserWrongQuestionRepository extends JpaRepository<UserWrongQuestion, Long> {
    List<UserWrongQuestion> findByStudentId(Long studentId);
    List<UserWrongQuestion> findByStudentIdAndSubjectId(Long studentId, Long subjectId);
}
