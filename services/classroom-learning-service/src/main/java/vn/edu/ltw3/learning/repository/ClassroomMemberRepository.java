package vn.edu.ltw3.learning.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.edu.ltw3.learning.entity.ClassroomMember;
import vn.edu.ltw3.learning.entity.MemberStatus;

public interface ClassroomMemberRepository extends JpaRepository<ClassroomMember, Long> {
    List<ClassroomMember> findByClassroomId(Long classroomId);
    List<ClassroomMember> findByStudentId(Long studentId);
    List<ClassroomMember> findByClassroomIdAndStatus(Long classroomId, MemberStatus status);
}
