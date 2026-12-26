package vn.edu.ltw3.learning.service;

import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import vn.edu.ltw3.learning.client.ExamServiceClient;
import vn.edu.ltw3.learning.config.AuthContext;
import vn.edu.ltw3.learning.config.AuthPrincipal;
import vn.edu.ltw3.learning.config.LearningApiException;
import vn.edu.ltw3.learning.dto.MockExamSummaryDto;
import vn.edu.ltw3.learning.entity.*;
import vn.edu.ltw3.learning.repository.*;

// Dịch vụ CRUD cho Bài học (lessons), Tiến độ (lesson_progress), Lịch học (class_schedules) và Bài tập (classroom_assignments)
@Service
public class LearningActivityService {

    private final CourseCatalogService catalogService;
    private final LessonRepository lessonRepo;
    private final LessonProgressRepository progressRepo;
    private final ClassScheduleRepository scheduleRepo;
    private final ClassroomAssignmentRepository assignmentRepo;
    private final ClassroomMemberRepository memberRepo;
    private final ExamServiceClient examClient;

    public LearningActivityService(
            CourseCatalogService catalogService,
            LessonRepository lessonRepo,
            LessonProgressRepository progressRepo,
            ClassScheduleRepository scheduleRepo,
            ClassroomAssignmentRepository assignmentRepo,
            ClassroomMemberRepository memberRepo,
            ExamServiceClient examClient
    ) {
        this.catalogService = catalogService;
        this.lessonRepo = lessonRepo;
        this.progressRepo = progressRepo;
        this.scheduleRepo = scheduleRepo;
        this.assignmentRepo = assignmentRepo;
        this.memberRepo = memberRepo;
        this.examClient = examClient;
    }

    // --- Lessons ---
    // Lấy danh sách bài học (sắp xếp theo orderIndex nếu lọc theo sectionId)
    public List<Lesson> listLessons(Long sectionId) {
        if (sectionId != null) {
            return lessonRepo.findBySectionIdOrderByOrderIndexAsc(sectionId);
        }
        return lessonRepo.findAll();
    }

    // Lấy chi tiết một bài học theo id
    public Lesson getLesson(Long id) {
        return lessonRepo.findById(id)
                .orElseThrow(() -> new LearningApiException(HttpStatus.NOT_FOUND, "Không tìm thấy bài học id=" + id));
    }

    // Tạo bài học mới thuộc một chương học (chỉ TEACHER/ADMIN)
    public Lesson createLesson(Lesson payload) {
        AuthContext.requireTeacherOrAdmin();
        if (payload.getSectionId() == null || payload.getTitle() == null || payload.getTitle().isBlank()) {
            throw new LearningApiException(HttpStatus.BAD_REQUEST, "sectionId và title là bắt buộc.");
        }
        catalogService.getSection(payload.getSectionId());
        payload.setId(null);
        payload.setTitle(payload.getTitle().trim());
        return lessonRepo.save(payload);
    }

    // Cập nhật nội dung, video, PDF hoặc thứ tự bài học (chỉ TEACHER/ADMIN)
    public Lesson updateLesson(Long id, Lesson payload) {
        AuthContext.requireTeacherOrAdmin();
        Lesson current = getLesson(id);
        if (payload.getSectionId() != null) {
            catalogService.getSection(payload.getSectionId());
            current.setSectionId(payload.getSectionId());
        }
        if (payload.getTitle() != null && !payload.getTitle().isBlank()) {
            current.setTitle(payload.getTitle().trim());
        }
        if (payload.getContentHtml() != null) {
            current.setContentHtml(payload.getContentHtml());
        }
        if (payload.getVideoUrl() != null) {
            current.setVideoUrl(payload.getVideoUrl());
        }
        if (payload.getAttachmentPdfUrl() != null) {
            current.setAttachmentPdfUrl(payload.getAttachmentPdfUrl());
        }
        if (payload.getOrderIndex() != null) {
            current.setOrderIndex(payload.getOrderIndex());
        }
        return lessonRepo.save(current);
    }

    // Xóa bài học theo id (chỉ TEACHER/ADMIN)
    public void deleteLesson(Long id) {
        AuthContext.requireTeacherOrAdmin();
        lessonRepo.delete(getLesson(id));
    }

    // --- Lesson Progress ---
    // Lấy danh sách tiến độ học (TEACHER/ADMIN xem tất cả; STUDENT chỉ xem của chính mình)
    public List<LessonProgress> listProgress(Long studentId, Long lessonId) {
        AuthPrincipal actor = AuthContext.require();
        if (!actor.isTeacherOrAdmin()) {
            if (studentId != null && !actor.userId().equals(studentId)) {
                throw new LearningApiException(HttpStatus.FORBIDDEN, "Sinh viên chỉ được xem tiến độ học của chính mình.");
            }
            if (lessonId != null) {
                return progressRepo.findByStudentIdAndLessonId(actor.userId(), lessonId).map(List::of).orElse(List.of());
            }
            return progressRepo.findByStudentId(actor.userId());
        }
        if (studentId != null && lessonId != null) {
            return progressRepo.findByStudentIdAndLessonId(studentId, lessonId).map(List::of).orElse(List.of());
        }
        if (studentId != null) {
            return progressRepo.findByStudentId(studentId);
        }
        if (lessonId != null) {
            return progressRepo.findByLessonId(lessonId);
        }
        return progressRepo.findAll();
    }

    // Lấy chi tiết tiến độ học theo id (TEACHER/ADMIN hoặc chính sinh viên sở hữu)
    public LessonProgress getProgress(Long id) {
        LessonProgress progress = progressRepo.findById(id)
                .orElseThrow(() -> new LearningApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tiến độ bài học id=" + id));
        AuthContext.requireSelfOrTeacherOrAdmin(progress.getStudentId());
        return progress;
    }

    // Tạo bản ghi tiến độ học bài (STUDENT chỉ được tạo cho chính mình)
    public LessonProgress createProgress(LessonProgress payload) {
        AuthPrincipal actor = AuthContext.require();
        if (payload.getLessonId() == null) {
            throw new LearningApiException(HttpStatus.BAD_REQUEST, "lessonId là bắt buộc.");
        }
        if (!actor.isTeacherOrAdmin()) {
            if (payload.getStudentId() != null && !actor.userId().equals(payload.getStudentId())) {
                throw new LearningApiException(HttpStatus.FORBIDDEN, "Sinh viên chỉ được ghi nhận tiến độ cho chính mình.");
            }
            payload.setStudentId(actor.userId());
        } else if (payload.getStudentId() == null) {
            throw new LearningApiException(HttpStatus.BAD_REQUEST, "studentId là bắt buộc.");
        }
        getLesson(payload.getLessonId());
        payload.setId(null);
        return progressRepo.save(payload);
    }

    // Cập nhật trạng thái hoàn thành bài học (TEACHER/ADMIN hoặc chính sinh viên sở hữu)
    public LessonProgress updateProgress(Long id, LessonProgress payload) {
        LessonProgress current = getProgress(id);
        if (payload.getIsCompleted() != null) {
            current.setIsCompleted(payload.getIsCompleted());
            if (Boolean.TRUE.equals(payload.getIsCompleted())) {
                current.setCompletedAt(payload.getCompletedAt() != null ? payload.getCompletedAt() : LocalDateTime.now());
            } else {
                current.setCompletedAt(null);
            }
        }
        return progressRepo.save(current);
    }

    // Xóa bản ghi tiến độ học theo id (chỉ TEACHER/ADMIN)
    public void deleteProgress(Long id) {
        AuthContext.requireTeacherOrAdmin();
        LessonProgress current = progressRepo.findById(id)
                .orElseThrow(() -> new LearningApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tiến độ bài học id=" + id));
        progressRepo.delete(current);
    }

    // --- Class Schedules ---
    // Lấy danh sách lịch học của lớp (lọc theo classroomId hoặc trạng thái)
    public List<ClassSchedule> listSchedules(Long classroomId, ScheduleStatus status) {
        if (classroomId != null) {
            return scheduleRepo.findByClassroomIdOrderByScheduleDateAscStartTimeAsc(classroomId);
        }
        if (status != null) {
            return scheduleRepo.findByStatus(status);
        }
        return scheduleRepo.findAll();
    }

    // Lấy chi tiết một lịch học theo id
    public ClassSchedule getSchedule(Long id) {
        return scheduleRepo.findById(id)
                .orElseThrow(() -> new LearningApiException(HttpStatus.NOT_FOUND, "Không tìm thấy lịch học id=" + id));
    }

    // Tạo lịch học mới cho lớp (chỉ TEACHER/ADMIN, kiểm tra startTime < endTime)
    public ClassSchedule createSchedule(ClassSchedule payload) {
        AuthContext.requireTeacherOrAdmin();
        if (payload.getClassroomId() == null || payload.getTitle() == null || payload.getTitle().isBlank()
                || payload.getScheduleDate() == null || payload.getStartTime() == null || payload.getEndTime() == null) {
            throw new LearningApiException(HttpStatus.BAD_REQUEST, "classroomId, title, scheduleDate, startTime và endTime là bắt buộc.");
        }
        validateScheduleTimeRange(payload.getStartTime(), payload.getEndTime());
        catalogService.getClassroom(payload.getClassroomId());
        if (payload.getSectionId() != null) {
            catalogService.getSection(payload.getSectionId());
        }
        payload.setId(null);
        payload.setTitle(payload.getTitle().trim());
        return scheduleRepo.save(payload);
    }

    // Cập nhật thời gian, link phòng học hoặc trạng thái buổi học (chỉ TEACHER/ADMIN)
    public ClassSchedule updateSchedule(Long id, ClassSchedule payload) {
        AuthContext.requireTeacherOrAdmin();
        ClassSchedule current = getSchedule(id);
        if (payload.getSectionId() != null) {
            catalogService.getSection(payload.getSectionId());
            current.setSectionId(payload.getSectionId());
        }
        if (payload.getTitle() != null && !payload.getTitle().isBlank()) {
            current.setTitle(payload.getTitle().trim());
        }
        if (payload.getScheduleDate() != null) {
            current.setScheduleDate(payload.getScheduleDate());
        }
        LocalTime nextStart = payload.getStartTime() != null ? payload.getStartTime() : current.getStartTime();
        LocalTime nextEnd = payload.getEndTime() != null ? payload.getEndTime() : current.getEndTime();
        validateScheduleTimeRange(nextStart, nextEnd);
        current.setStartTime(nextStart);
        current.setEndTime(nextEnd);
        if (payload.getMeetingUrl() != null) {
            current.setMeetingUrl(payload.getMeetingUrl());
        }
        if (payload.getStatus() != null) {
            current.setStatus(payload.getStatus());
        }
        if (payload.getNote() != null) {
            current.setNote(payload.getNote());
        }
        return scheduleRepo.save(current);
    }

    // Xóa lịch học theo id (chỉ TEACHER/ADMIN)
    public void deleteSchedule(Long id) {
        AuthContext.requireTeacherOrAdmin();
        scheduleRepo.delete(getSchedule(id));
    }

    // --- Classroom Assignments ---
    // Lấy danh sách bài tập được giao (lọc theo classroomId hoặc sectionId)
    public List<ClassroomAssignment> listAssignments(Long classroomId, Long sectionId) {
        if (classroomId != null) {
            return assignmentRepo.findByClassroomId(classroomId);
        }
        if (sectionId != null) {
            return assignmentRepo.findBySectionId(sectionId);
        }
        return assignmentRepo.findAll();
    }

    // Lấy chi tiết một bài tập lớp theo id
    public ClassroomAssignment getAssignment(Long id) {
        return assignmentRepo.findById(id)
                .orElseThrow(() -> new LearningApiException(HttpStatus.NOT_FOUND, "Không tìm thấy bài tập id=" + id));
    }

    // Tạo bài tập mới gắn với một đề thi mẫu (xác thực mockExamId bên exam-service và tự gửi thông báo ASSIGNMENT cho sinh viên APPROVED)
    public ClassroomAssignment createAssignment(ClassroomAssignment payload) {
        AuthContext.requireTeacherOrAdmin();
        if (payload.getClassroomId() == null || payload.getMockExamId() == null || payload.getMockExamId().isBlank()
                || payload.getTitle() == null || payload.getTitle().isBlank()) {
            throw new LearningApiException(HttpStatus.BAD_REQUEST, "classroomId, mockExamId và title là bắt buộc.");
        }
        validateAssignmentDatesAndAttempts(payload.getStartTime(), payload.getDeadline(), payload.getMaxAttempts());
        Classroom classroom = catalogService.getClassroom(payload.getClassroomId());
        if (payload.getSectionId() != null) {
            catalogService.getSection(payload.getSectionId());
        }
        String mockExamId = payload.getMockExamId().trim();
        MockExamSummaryDto mockExam = examClient.verifyMockExamExists(mockExamId);

        payload.setId(null);
        payload.setMockExamId(mockExamId);
        payload.setTitle(payload.getTitle().trim());
        ClassroomAssignment saved = assignmentRepo.save(payload);

        List<Long> approvedStudentIds = memberRepo
                .findByClassroomIdAndStatus(classroom.getId(), MemberStatus.APPROVED)
                .stream()
                .map(ClassroomMember::getStudentId)
                .toList();
        examClient.sendAssignmentNotifications(approvedStudentIds, saved, classroom.getName(), mockExam.title());
        return saved;
    }

    // Cập nhật hạn nộp, số lượt làm tối đa hoặc đề thi của bài tập (chỉ TEACHER/ADMIN, xác thực mockExamId nếu thay đổi)
    public ClassroomAssignment updateAssignment(Long id, ClassroomAssignment payload) {
        AuthContext.requireTeacherOrAdmin();
        ClassroomAssignment current = getAssignment(id);
        if (payload.getSectionId() != null) {
            catalogService.getSection(payload.getSectionId());
            current.setSectionId(payload.getSectionId());
        }
        if (payload.getMockExamId() != null && !payload.getMockExamId().isBlank()) {
            String nextMockExamId = payload.getMockExamId().trim();
            if (!nextMockExamId.equals(current.getMockExamId())) {
                examClient.verifyMockExamExists(nextMockExamId);
            }
            current.setMockExamId(nextMockExamId);
        }
        if (payload.getTitle() != null && !payload.getTitle().isBlank()) {
            current.setTitle(payload.getTitle().trim());
        }
        LocalDateTime nextStart = payload.getStartTime() != null ? payload.getStartTime() : current.getStartTime();
        LocalDateTime nextDeadline = payload.getDeadline() != null ? payload.getDeadline() : current.getDeadline();
        Integer nextMaxAttempts = payload.getMaxAttempts() != null ? payload.getMaxAttempts() : current.getMaxAttempts();
        validateAssignmentDatesAndAttempts(nextStart, nextDeadline, nextMaxAttempts);
        current.setStartTime(nextStart);
        current.setDeadline(nextDeadline);
        current.setMaxAttempts(nextMaxAttempts);
        return assignmentRepo.save(current);
    }

    // Xóa bài tập lớp theo id (chỉ TEACHER/ADMIN)
    public void deleteAssignment(Long id) {
        AuthContext.requireTeacherOrAdmin();
        assignmentRepo.delete(getAssignment(id));
    }

    // Kiểm tra giờ bắt đầu buổi học phải đứng trước giờ kết thúc
    private void validateScheduleTimeRange(LocalTime startTime, LocalTime endTime) {
        if (!startTime.isBefore(endTime)) {
            throw new LearningApiException(HttpStatus.BAD_REQUEST, "startTime phải sớm hơn endTime.");
        }
    }

    // Kiểm tra thời gian giao bài và số lượt làm bài tối đa (>= 1)
    private void validateAssignmentDatesAndAttempts(LocalDateTime startTime, LocalDateTime deadline, Integer maxAttempts) {
        if (maxAttempts != null && maxAttempts < 1) {
            throw new LearningApiException(HttpStatus.BAD_REQUEST, "maxAttempts phải lớn hơn hoặc bằng 1.");
        }
        if (startTime != null && deadline != null && !startTime.isBefore(deadline)) {
            throw new LearningApiException(HttpStatus.BAD_REQUEST, "startTime phải sớm hơn deadline.");
        }
    }
}
