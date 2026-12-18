package vn.edu.ltw3.exam.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.edu.ltw3.exam.entity.ExamType;
import vn.edu.ltw3.exam.entity.MockExam;

public interface MockExamRepository extends JpaRepository<MockExam, String> {
    List<MockExam> findBySubjectId(Long subjectId);
    List<MockExam> findByExamType(ExamType examType);
    List<MockExam> findByIsPublic(Boolean isPublic);
}
