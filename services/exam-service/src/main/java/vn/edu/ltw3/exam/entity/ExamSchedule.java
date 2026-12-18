package vn.edu.ltw3.exam.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "exam_schedules")
public class ExamSchedule {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "mock_exam_id", nullable = false, length = 36, columnDefinition = "CHAR(36)")
    private String mockExamId;

    @Column(name = "classroom_id")
    private Long classroomId;

    @Column(name = "subject_id", nullable = false)
    private Long subjectId;

    @Column(nullable = false, length = 255)
    private String title;

    @Column(name = "start_at", nullable = false)
    private LocalDateTime startAt;

    @Column(name = "end_at", nullable = false)
    private LocalDateTime endAt;

    @Column(name = "late_entry_minutes", nullable = false)
    private Integer lateEntryMinutes = 15;

    @Column(name = "max_attempts", nullable = false)
    private Integer maxAttempts = 1;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ExamScheduleStatus status = ExamScheduleStatus.SCHEDULED;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void initDefaults() {
        if (lateEntryMinutes == null) {
            lateEntryMinutes = 15;
        }
        if (maxAttempts == null) {
            maxAttempts = 1;
        }
        if (status == null) {
            status = ExamScheduleStatus.SCHEDULED;
        }
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getMockExamId() { return mockExamId; }
    public void setMockExamId(String mockExamId) { this.mockExamId = mockExamId; }
    public Long getClassroomId() { return classroomId; }
    public void setClassroomId(Long classroomId) { this.classroomId = classroomId; }
    public Long getSubjectId() { return subjectId; }
    public void setSubjectId(Long subjectId) { this.subjectId = subjectId; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public LocalDateTime getStartAt() { return startAt; }
    public void setStartAt(LocalDateTime startAt) { this.startAt = startAt; }
    public LocalDateTime getEndAt() { return endAt; }
    public void setEndAt(LocalDateTime endAt) { this.endAt = endAt; }
    public Integer getLateEntryMinutes() { return lateEntryMinutes; }
    public void setLateEntryMinutes(Integer lateEntryMinutes) { this.lateEntryMinutes = lateEntryMinutes; }
    public Integer getMaxAttempts() { return maxAttempts; }
    public void setMaxAttempts(Integer maxAttempts) { this.maxAttempts = maxAttempts; }
    public ExamScheduleStatus getStatus() { return status; }
    public void setStatus(ExamScheduleStatus status) { this.status = status; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
