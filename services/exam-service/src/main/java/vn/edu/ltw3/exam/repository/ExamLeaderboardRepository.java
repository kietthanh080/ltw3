package vn.edu.ltw3.exam.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.edu.ltw3.exam.entity.ExamLeaderboard;

public interface ExamLeaderboardRepository extends JpaRepository<ExamLeaderboard, Long> {
    List<ExamLeaderboard> findByMockExamIdOrderByBestScoreDesc(String mockExamId);
    List<ExamLeaderboard> findByStudentId(Long studentId);
}
