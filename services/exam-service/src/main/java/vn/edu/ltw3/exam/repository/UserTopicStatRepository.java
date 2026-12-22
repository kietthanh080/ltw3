package vn.edu.ltw3.exam.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.edu.ltw3.exam.entity.UserTopicStat;

public interface UserTopicStatRepository extends JpaRepository<UserTopicStat, Long> {
    List<UserTopicStat> findByStudentId(Long studentId);
    List<UserTopicStat> findByStudentIdAndSubjectId(Long studentId, Long subjectId);
    Optional<UserTopicStat> findByStudentIdAndSubjectIdAndSectionTag(
            Long studentId, Long subjectId, String sectionTag);
}
