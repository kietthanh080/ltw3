package vn.edu.ltw3.learning.dto;

import java.util.List;
import vn.edu.ltw3.learning.entity.ClassSchedule;
import vn.edu.ltw3.learning.entity.Classroom;
import vn.edu.ltw3.learning.entity.ClassroomAssignment;
import vn.edu.ltw3.learning.entity.Subject;

// Tổng quan lớp học gồm thông tin lớp, môn học, số thành viên đã duyệt, cây chương/bài, lịch học và bài tập
public record ClassroomOverviewResponse(
        Classroom classroom,
        Subject subject,
        long approvedMemberCount,
        List<SectionWithLessonsResponse> sections,
        List<ClassSchedule> schedules,
        List<ClassroomAssignment> assignments
) {}
