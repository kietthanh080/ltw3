package vn.edu.ltw3.learning.service;

import java.time.LocalDateTime;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import vn.edu.ltw3.learning.config.LearningApiException;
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

    public LearningActivityService(
            CourseCatalogService catalogService,
            LessonRepository lessonRepo,
            LessonProgressRepository progressRepo,
            ClassScheduleRepository scheduleRepo,
            ClassroomAssignmentRepository assignmentRepo
    ) {
        this.catalogService = catalogService;
        this.lessonRepo = lessonRepo;
        this.progressRepo = progressRepo;
        this.scheduleRepo = scheduleRepo;
        this.assignmentRepo = assignmentRepo;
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

    // Tạo bài học mới thuộc một chương học
    public Lesson createLesson(Lesson payload) {
        if (payload.getSectionId() == null || payload.getTitle() == null || payload.getTitle().isBlank()) {
            throw new LearningApiException(HttpStatus.BAD_REQUEST, "sectionId và title là bắt buộc.");
        }
        catalogService.getSection(payload.getSectionId());
        payload.setId(null);
        payload.setTitle(payload.getTitle().trim());
        return lessonRepo.save(payload);
    }

    // Cập nhật nội dung, video, PDF hoặc thứ tự bài học
    public Lesson updateLesson(Long id, Lesson payload) {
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

    // Xóa bài học theo id
    public void deleteLesson(Long id) {
        lessonRepo.delete(getLesson(id));
    }

    // --- Lesson Progress ---
    // Lấy danh sách tiến độ học (lọc theo studentId và/hoặc lessonId)
    public List<LessonProgress> listProgress(Long studentId, Long lessonId) {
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

    // Lấy chi tiết tiến độ học theo id
    public LessonProgress getProgress(Long id) {
        return progressRepo.findById(id)
                .orElseThrow(() -> new LearningApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tiến độ bài học id=" + id));
    }

    // Tạo bản ghi tiến độ học bài cho sinh viên
    public LessonProgress createProgress(LessonProgress payload) {
        if (payload.getStudentId() == null || payload.getLessonId() == null) {
            throw new LearningApiException(HttpStatus.BAD_REQUEST, "studentId và lessonId là bắt buộc.");
        }
        getLesson(payload.getLessonId());
        payload.setId(null);
        return progressRepo.save(payload);
    }

    // Cập nhật trạng thái hoàn thành bài học (tự gán thời điểm completedAt khi isCompleted = true)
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

    // Xóa bản ghi tiến độ học theo id
    public void deleteProgress(Long id) {
        progressRepo.delete(getProgress(id));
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

    // Tạo lịch học mới cho lớp
    public ClassSchedule createSchedule(ClassSchedule payload) {
        if (payload.getClassroomId() == null || payload.getTitle() == null || payload.getTitle().isBlank()
                || payload.getScheduleDate() == null || payload.getStartTime() == null || payload.getEndTime() == null) {
            throw new LearningApiException(HttpStatus.BAD_REQUEST, "classroomId, title, scheduleDate, startTime và endTime là bắt buộc.");
        }
        catalogService.getClassroom(payload.getClassroomId());
        if (payload.getSectionId() != null) {
            catalogService.getSection(payload.getSectionId());
        }
        payload.setId(null);
        payload.setTitle(payload.getTitle().trim());
        return scheduleRepo.save(payload);
    }

    // Cập nhật thời gian, link phòng học hoặc trạng thái buổi học
    public ClassSchedule updateSchedule(Long id, ClassSchedule payload) {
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
        if (payload.getStartTime() != null) {
            current.setStartTime(payload.getStartTime());
        }
        if (payload.getEndTime() != null) {
            current.setEndTime(payload.getEndTime());
        }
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

    // Xóa lịch học theo id
    public void deleteSchedule(Long id) {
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

    // Tạo bài tập mới gắn với một đề thi mẫu (mockExamId)
    public ClassroomAssignment createAssignment(ClassroomAssignment payload) {
        if (payload.getClassroomId() == null || payload.getMockExamId() == null || payload.getMockExamId().isBlank()
                || payload.getTitle() == null || payload.getTitle().isBlank()) {
            throw new LearningApiException(HttpStatus.BAD_REQUEST, "classroomId, mockExamId và title là bắt buộc.");
        }
        catalogService.getClassroom(payload.getClassroomId());
        if (payload.getSectionId() != null) {
            catalogService.getSection(payload.getSectionId());
        }
        payload.setId(null);
        payload.setMockExamId(payload.getMockExamId().trim());
        payload.setTitle(payload.getTitle().trim());
        return assignmentRepo.save(payload);
    }

    // Cập nhật hạn nộp, số lượt làm tối đa hoặc đề thi của bài tập
    public ClassroomAssignment updateAssignment(Long id, ClassroomAssignment payload) {
        ClassroomAssignment current = getAssignment(id);
        if (payload.getSectionId() != null) {
            catalogService.getSection(payload.getSectionId());
            current.setSectionId(payload.getSectionId());
        }
        if (payload.getMockExamId() != null && !payload.getMockExamId().isBlank()) {
            current.setMockExamId(payload.getMockExamId().trim());
        }
        if (payload.getTitle() != null && !payload.getTitle().isBlank()) {
            current.setTitle(payload.getTitle().trim());
        }
        if (payload.getStartTime() != null) {
            current.setStartTime(payload.getStartTime());
        }
        if (payload.getDeadline() != null) {
            current.setDeadline(payload.getDeadline());
        }
        if (payload.getMaxAttempts() != null) {
            current.setMaxAttempts(payload.getMaxAttempts());
        }
        return assignmentRepo.save(current);
    }

    // Xóa bài tập lớp theo id
    public void deleteAssignment(Long id) {
        assignmentRepo.delete(getAssignment(id));
    }
}
