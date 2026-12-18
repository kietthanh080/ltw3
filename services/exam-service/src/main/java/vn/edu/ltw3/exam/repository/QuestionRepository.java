package vn.edu.ltw3.exam.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.edu.ltw3.exam.entity.Difficulty;
import vn.edu.ltw3.exam.entity.Question;
import vn.edu.ltw3.exam.entity.QuestionType;

public interface QuestionRepository extends JpaRepository<Question, String> {
    List<Question> findBySubjectId(Long subjectId);
    List<Question> findBySubjectIdAndSectionTag(Long subjectId, String sectionTag);
    List<Question> findBySubjectIdAndDifficulty(Long subjectId, Difficulty difficulty);
    List<Question> findByType(QuestionType type);
}
