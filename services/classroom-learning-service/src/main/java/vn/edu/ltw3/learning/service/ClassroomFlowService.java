package vn.edu.ltw3.learning.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.ltw3.learning.client.AuthServiceClient;
import vn.edu.ltw3.learning.config.AuthContext;
import vn.edu.ltw3.learning.config.AuthPrincipal;
import vn.edu.ltw3.learning.config.LearningApiException;
import vn.edu.ltw3.learning.dto.ClassroomOverviewResponse;
import vn.edu.ltw3.learning.dto.CompleteLessonRequest;
import vn.edu.ltw3.learning.dto.CompleteLessonResponse;
import vn.edu.ltw3.learning.dto.JoinClassroomRequest;
import vn.edu.ltw3.learning.dto.SectionWithLessonsResponse;
import vn.edu.ltw3.learning.dto.UpdateMemberStatusRequest;
import vn.edu.ltw3.learning.dto.UserSummaryDto;
import vn.edu.ltw3.learning.entity.*;
import vn.edu.ltw3.learning.repository.*;

// Dịch vụ xử lý các luồng nghiệp vụ lớp học: tham gia bằng joinCode, duyệt thành viên, hoàn thành bài tính tiến độ và tổng quan lớp
@Service
public class ClassroomFlowService {

    private final SubjectRepository subjectRepo;
    private final ClassroomRepository classroomRepo;
    private final ClassroomMemberRepository memberRepo;
    private final SectionRepository sectionRepo;
    private final LessonRepository lessonRepo;
    private final LessonProgressRepository progressRepo;
    private final ClassScheduleRepository scheduleRepo;
    private final ClassroomAssignmentRepository assignmentRepo;
    private final AuthServiceClient authClient;

    public ClassroomFlowService(
            SubjectRepository subjectRepo,
            ClassroomRepository classroomRepo,
            ClassroomMemberRepository memberRepo,
            SectionRepository sectionRepo,
            LessonRepository lessonRepo,
            LessonProgressRepository progressRepo,
            ClassScheduleRepository scheduleRepo,
            ClassroomAssignmentRepository assignmentRepo,
            AuthServiceClient authClient
    ) {
        this.subjectRepo = subjectRepo;
        this.classroomRepo = classroomRepo;
        this.memberRepo = memberRepo;
        this.sectionRepo = sectionRepo;
        this.lessonRepo = lessonRepo;
        this.progressRepo = progressRepo;
        this.scheduleRepo = scheduleRepo;
        this.assignmentRepo = assignmentRepo;
        this.authClient = authClient;
    }

    // Sinh viên gửi yêu cầu tham gia lớp bằng mã joinCode (tạo bản ghi classroom_members trạng thái PENDING)
    @Transactional
    public ClassroomMember joinByCode(JoinClassroomRequest req) {
        AuthPrincipal actor = AuthContext.require();
        if (req == null || req.joinCode() == null || req.joinCode().isBlank()) {
            throw new LearningApiException(HttpStatus.BAD_REQUEST, "Vui lòng nhập mã tham gia lớp (joinCode).");
        }
        String code = req.joinCode().trim().toUpperCase();
        Classroom classroom = classroomRepo.findByJoinCode(code)
                .orElseThrow(() -> new LearningApiException(HttpStatus.NOT_FOUND, "Không tìm thấy lớp học với mã: " + code));

        if (!Boolean.TRUE.equals(classroom.getIsActive())) {
            throw new LearningApiException(HttpStatus.BAD_REQUEST, "Lớp học này hiện đã đóng.");
        }

        memberRepo.findByClassroomIdAndStudentId(classroom.getId(), actor.userId()).ifPresent(existing -> {
            if (existing.getStatus() == MemberStatus.BLOCKED) {
                throw new LearningApiException(HttpStatus.FORBIDDEN, "Bạn đã bị chặn khỏi lớp học này.");
            }
            throw new LearningApiException(HttpStatus.CONFLICT, "Bạn đã gửi yêu cầu hoặc đang ở trong lớp học này.");
        });

        ClassroomMember member = new ClassroomMember();
        member.setClassroomId(classroom.getId());
        member.setStudentId(actor.userId());
        member.setStatus(MemberStatus.PENDING);
        member.setProgressPercent(BigDecimal.ZERO);
        return memberRepo.save(member);
    }

    // Giảng viên hoặc quản trị viên duyệt/chặn thành viên lớp học
    @Transactional
    public ClassroomMember updateMemberStatus(Long memberId, UpdateMemberStatusRequest req) {
        AuthContext.requireTeacherOrAdmin();
        if (req == null || req.status() == null) {
            throw new LearningApiException(HttpStatus.BAD_REQUEST, "Trạng thái thành viên (status) là bắt buộc.");
        }
        ClassroomMember member = memberRepo.findById(memberId)
                .orElseThrow(() -> new LearningApiException(HttpStatus.NOT_FOUND, "Không tìm thấy thành viên lớp id=" + memberId));
        member.setStatus(req.status());
        return memberRepo.save(member);
    }

    // Sinh viên đánh dấu hoàn thành (hoặc chưa hoàn thành) bài học và tự động tính lại progress_percent trên classroom_members
    @Transactional
    public CompleteLessonResponse completeLesson(Long lessonId, CompleteLessonRequest req) {
        AuthPrincipal actor = AuthContext.require();
        boolean completed = req == null || req.isCompleted() == null || req.isCompleted();

        Lesson lesson = lessonRepo.findById(lessonId)
                .orElseThrow(() -> new LearningApiException(HttpStatus.NOT_FOUND, "Không tìm thấy bài học id=" + lessonId));
        Section section = sectionRepo.findById(lesson.getSectionId())
                .orElseThrow(() -> new LearningApiException(HttpStatus.NOT_FOUND, "Không tìm thấy chương học id=" + lesson.getSectionId()));
        Long classroomId = section.getClassroomId();

        // Upsert bản ghi lesson_progress cho (studentId, lessonId)
        LessonProgress progress = progressRepo.findByStudentIdAndLessonId(actor.userId(), lessonId)
                .orElseGet(() -> {
                    LessonProgress created = new LessonProgress();
                    created.setStudentId(actor.userId());
                    created.setLessonId(lessonId);
                    return created;
                });
        progress.setIsCompleted(completed);
        progress.setCompletedAt(completed ? LocalDateTime.now() : null);
        LessonProgress savedProgress = progressRepo.save(progress);

        // Lấy toàn bộ bài học thuộc lớp để tính lại phần trăm tiến độ chính xác
        List<Long> sectionIds = sectionRepo.findByClassroomIdOrderByOrderIndexAsc(classroomId).stream()
                .map(Section::getId)
                .toList();
        List<Long> lessonIds = sectionIds.isEmpty()
                ? List.of()
                : lessonRepo.findBySectionIdInOrderByOrderIndexAsc(sectionIds).stream()
                        .map(Lesson::getId)
                        .toList();

        int totalLessons = lessonIds.size();
        int completedLessons = totalLessons == 0
                ? 0
                : (int) progressRepo.countByStudentIdAndLessonIdInAndIsCompletedTrue(actor.userId(), lessonIds);
        BigDecimal percent = totalLessons == 0
                ? BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.valueOf(completedLessons)
                        .multiply(BigDecimal.valueOf(100))
                        .divide(BigDecimal.valueOf(totalLessons), 2, RoundingMode.HALF_UP);

        // Tự động cập nhật progress_percent nếu sinh viên đã là thành viên của lớp
        memberRepo.findByClassroomIdAndStudentId(classroomId, actor.userId()).ifPresent(member -> {
            member.setProgressPercent(percent);
            memberRepo.save(member);
        });

        return new CompleteLessonResponse(savedProgress, classroomId, completedLessons, totalLessons, percent);
    }

    // Lấy dữ liệu tổng quan một lớp học (thông tin lớp, môn, số thành viên đã duyệt, cây chương/bài, lịch học và bài tập)
    public ClassroomOverviewResponse getClassroomOverview(Long classroomId) {
        AuthContext.require();
        Classroom classroom = classroomRepo.findById(classroomId)
                .orElseThrow(() -> new LearningApiException(HttpStatus.NOT_FOUND, "Không tìm thấy lớp học id=" + classroomId));
        Subject subject = subjectRepo.findById(classroom.getSubjectId())
                .orElseThrow(() -> new LearningApiException(HttpStatus.NOT_FOUND, "Không tìm thấy môn học id=" + classroom.getSubjectId()));
        long approvedCount = memberRepo.countByClassroomIdAndStatus(classroomId, MemberStatus.APPROVED);

        List<Section> sections = sectionRepo.findByClassroomIdOrderByOrderIndexAsc(classroomId);
        List<Long> sectionIds = sections.stream().map(Section::getId).toList();
        Map<Long, List<Lesson>> lessonsBySection = sectionIds.isEmpty()
                ? Map.of()
                : lessonRepo.findBySectionIdInOrderByOrderIndexAsc(sectionIds).stream()
                        .collect(Collectors.groupingBy(Lesson::getSectionId));

        List<SectionWithLessonsResponse> sectionTree = sections.stream()
                .map(s -> new SectionWithLessonsResponse(
                        s.getId(),
                        s.getClassroomId(),
                        s.getTitle(),
                        s.getOrderIndex(),
                        lessonsBySection.getOrDefault(s.getId(), List.of())
                ))
                .toList();

        List<ClassSchedule> schedules = scheduleRepo.findByClassroomIdOrderByScheduleDateAscStartTimeAsc(classroomId);
        List<ClassroomAssignment> assignments = assignmentRepo.findByClassroomId(classroomId);
        List<ClassroomMember> members = memberRepo.findByClassroomId(classroomId);

        // Gọi một lượt batch sang auth-user-service để lấy cả thông tin giảng viên và danh sách sinh viên trong lớp
        Set<Long> userIds = new LinkedHashSet<>();
        if (classroom.getTeacherId() != null) {
            userIds.add(classroom.getTeacherId());
        }
        for (ClassroomMember member : members) {
            if (member.getStudentId() != null) {
                userIds.add(member.getStudentId());
            }
        }
        Map<Long, UserSummaryDto> users = authClient.getUsersByIds(userIds);

        UserSummaryDto teacher = users.get(classroom.getTeacherId());
        if (teacher != null) {
            classroom.setTeacherName(teacher.fullName());
            classroom.setTeacherEmail(teacher.email());
        }
        for (ClassroomMember member : members) {
            UserSummaryDto student = users.get(member.getStudentId());
            if (student != null) {
                member.setStudentName(student.fullName());
                member.setStudentEmail(student.email());
                member.setStudentAvatarUrl(student.avatarUrl());
            }
        }

        return new ClassroomOverviewResponse(
                classroom, subject, approvedCount, sectionTree, schedules, assignments, teacher, members);
    }
}
