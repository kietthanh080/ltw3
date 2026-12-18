package vn.edu.ltw3.exam.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.edu.ltw3.exam.entity.BookmarkedQuestion;

public interface BookmarkedQuestionRepository extends JpaRepository<BookmarkedQuestion, Long> {
    List<BookmarkedQuestion> findByStudentId(Long studentId);
    List<BookmarkedQuestion> findByStudentIdAndSubjectId(Long studentId, Long subjectId);
}
