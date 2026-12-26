package vn.edu.ltw3.exam.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;
import vn.edu.ltw3.exam.client.LearningServiceClient;
import vn.edu.ltw3.exam.config.AuthContext;
import vn.edu.ltw3.exam.config.AuthPrincipal;
import vn.edu.ltw3.exam.config.ExamApiException;
import vn.edu.ltw3.exam.dto.*;
import vn.edu.ltw3.exam.entity.*;
import vn.edu.ltw3.exam.repository.*;

// Dịch vụ xử lý trọn vẹn các luồng thi trắc nghiệm: bắt đầu thi (ẩn đáp án), lưu nháp, nộp bài tự chấm điểm, xem kết quả, ôn câu sai và đọc hết thông báo
@Service
public class ExamFlowService {

    private final QuestionRepository questionRepo;
    private final MockExamRepository mockExamRepo;
    private final ExamScheduleRepository scheduleRepo;
    private final ExamAttemptRepository attemptRepo;
    private final AttemptAnswerRepository answerRepo;
    private final UserWrongQuestionRepository wrongRepo;
    private final ExamSessionRepository sessionRepo;
    private final ExamLeaderboardRepository leaderboardRepo;
    private final UserTopicStatRepository topicStatRepo;
    private final NotificationRepository notificationRepo;
    private final ObjectMapper objectMapper;
    private final LearningServiceClient learningClient;

    public ExamFlowService(
            QuestionRepository questionRepo,
            MockExamRepository mockExamRepo,
            ExamScheduleRepository scheduleRepo,
            ExamAttemptRepository attemptRepo,
            AttemptAnswerRepository answerRepo,
            UserWrongQuestionRepository wrongRepo,
            ExamSessionRepository sessionRepo,
            ExamLeaderboardRepository leaderboardRepo,
            UserTopicStatRepository topicStatRepo,
            NotificationRepository notificationRepo,
            ObjectMapper objectMapper,
            LearningServiceClient learningClient
    ) {
        this.questionRepo = questionRepo;
        this.mockExamRepo = mockExamRepo;
        this.scheduleRepo = scheduleRepo;
        this.attemptRepo = attemptRepo;
        this.answerRepo = answerRepo;
        this.wrongRepo = wrongRepo;
        this.sessionRepo = sessionRepo;
        this.leaderboardRepo = leaderboardRepo;
        this.topicStatRepo = topicStatRepo;
        this.notificationRepo = notificationRepo;
        this.objectMapper = objectMapper;
        this.learningClient = learningClient;
    }

    // Bắt đầu hoặc khôi phục lượt thi đang làm dở (đồng thời lọc bỏ cờ đáp án đúng khỏi optionsJson)
    @Transactional
    public StartExamResponse startExam(StartExamRequest req) {
        AuthPrincipal actor = AuthContext.require();
        if (req == null || req.mockExamId() == null || req.mockExamId().isBlank()) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "mockExamId là bắt buộc.");
        }
        String mockExamId = req.mockExamId().trim();
        MockExam mockExam = mockExamRepo.findById(mockExamId)
                .orElseThrow(() -> new ExamApiException(HttpStatus.NOT_FOUND, "Không tìm thấy đề mẫu id=" + mockExamId));

        if (req.scheduleId() != null) {
            ExamSchedule schedule = scheduleRepo.findById(req.scheduleId())
                    .orElseThrow(() -> new ExamApiException(HttpStatus.NOT_FOUND, "Không tìm thấy lịch thi id=" + req.scheduleId()));
            if (!mockExamId.equals(schedule.getMockExamId())) {
                throw new ExamApiException(HttpStatus.BAD_REQUEST, "Lịch thi không thuộc đề mẫu đã chọn.");
            }
            if (schedule.getStatus() != ExamScheduleStatus.ONGOING) {
                throw new ExamApiException(HttpStatus.BAD_REQUEST, "Lịch thi hiện không ở trạng thái ONGOING.");
            }
            // Kiểm tra sinh viên đã được APPROVED trong lớp học tương ứng bên classroom-learning-service hay chưa
            if (schedule.getClassroomId() != null && !actor.isTeacherOrAdmin()) {
                MembershipCheckDto membership = learningClient.checkStudentApproved(
                        schedule.getClassroomId(), actor.userId());
                if (membership == null || !membership.approved()) {
                    String status = membership != null ? membership.status() : "UNKNOWN";
                    throw new ExamApiException(
                            HttpStatus.FORBIDDEN,
                            "Bạn chưa được duyệt (APPROVED) vào lớp học id=" + schedule.getClassroomId()
                                    + " nên không thể tham gia lịch thi này (trạng thái: " + status + ")."
                    );
                }
            }
            long usedAttempts = attemptRepo.countByStudentIdAndScheduleId(actor.userId(), schedule.getId());
            if (usedAttempts >= schedule.getMaxAttempts()) {
                throw new ExamApiException(HttpStatus.BAD_REQUEST, "Bạn đã dùng hết số lượt thi cho phép của lịch thi này.");
            }
        }

        List<Question> orderedQuestions = loadOrderedQuestions(mockExam.getQuestionIds());
        List<ExamQuestionView> maskedQuestions = orderedQuestions.stream()
                .map(this::toMaskedQuestionView)
                .toList();

        // Nếu sinh viên đang có lượt thi IN_PROGRESS kèm phiên còn hạn cho cùng đề thì khôi phục lại (hỗ trợ F5)
        Optional<ExamAttempt> existingOpt = attemptRepo
                .findFirstByStudentIdAndMockExamIdAndStatusOrderByStartedAtDesc(
                        actor.userId(), mockExamId, AttemptStatus.IN_PROGRESS);
        if (existingOpt.isPresent()) {
            ExamAttempt existing = existingOpt.get();
            Optional<ExamSession> sessionOpt = sessionRepo.findById(existing.getId());
            if (sessionOpt.isPresent() && sessionOpt.get().getExpiresAt().isAfter(LocalDateTime.now())) {
                ExamSession existingSession = sessionOpt.get();
                return new StartExamResponse(
                        existing, mockExam, existingSession.getEndTime(),
                        existingSession.getAnswersJson(), maskedQuestions);
            }
        }

        ExamAttempt attempt = new ExamAttempt();
        attempt.setStudentId(actor.userId());
        attempt.setMockExamId(mockExamId);
        attempt.setScheduleId(req.scheduleId());
        attempt.setAssignmentId(req.assignmentId());
        attempt.setSubjectId(mockExam.getSubjectId());
        attempt.setMode(req.mode() != null ? req.mode() : mockExam.getExamType());
        attempt.setStatus(AttemptStatus.IN_PROGRESS);
        attempt.setScore(BigDecimal.ZERO);
        attempt.setTotalCorrect(0);
        attempt.setTotalQuestions(orderedQuestions.isEmpty() ? mockExam.getTotalQuestions() : orderedQuestions.size());
        attempt.setDurationSeconds(0);
        ExamAttempt savedAttempt = attemptRepo.save(attempt);

        LocalDateTime endTime = LocalDateTime.now().plusMinutes(Math.max(1, mockExam.getDurationMinutes()));
        ExamSession session = new ExamSession();
        session.setAttemptId(savedAttempt.getId());
        session.setStudentId(actor.userId());
        session.setEndTime(endTime);
        session.setExpiresAt(endTime.plusMinutes(5));
        session.setAnswersJson("{}");
        ExamSession savedSession = sessionRepo.save(session);

        return new StartExamResponse(
                savedAttempt, mockExam, savedSession.getEndTime(),
                savedSession.getAnswersJson(), maskedQuestions);
    }

    // Lưu nháp đáp án tự động (auto-save) vào phiên thi đang mở
    @Transactional
    public ExamSession saveSessionAnswers(Long attemptId, SaveExamSessionRequest req) {
        ExamAttempt attempt = getOwnedAttempt(attemptId);
        if (attempt.getStatus() != AttemptStatus.IN_PROGRESS) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "Lượt thi này đã kết thúc, không thể lưu nháp.");
        }
        ExamSession session = sessionRepo.findById(attemptId)
                .orElseThrow(() -> new ExamApiException(HttpStatus.NOT_FOUND, "Không tìm thấy phiên thi attemptId=" + attemptId));
        if (session.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "Phiên thi đã hết hạn.");
        }

        String serializedJson;
        if (req != null && req.answers() != null) {
            serializedJson = serializeMap(req.answers());
        } else if (req != null && req.answersJson() != null && !req.answersJson().isBlank()) {
            // Xác thực chuỗi JSON đúng định dạng object key-value trước khi lưu
            parseAnswersMap(req.answersJson());
            serializedJson = req.answersJson().trim();
        } else {
            serializedJson = "{}";
        }
        session.setAnswersJson(serializedJson);
        return sessionRepo.save(session);
    }

    // Nộp bài, tự chấm điểm theo options_json và cập nhật đồng bộ câu sai, xếp hạng, thống kê chuyên đề, thông báo
    @Transactional
    public ExamResultResponse submitExam(Long attemptId, SubmitExamRequest req) {
        ExamAttempt attempt = getOwnedAttempt(attemptId);
        if (attempt.getStatus() != AttemptStatus.IN_PROGRESS) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "Lượt thi này đã được nộp trước đó.");
        }

        MockExam mockExam = mockExamRepo.findById(attempt.getMockExamId())
                .orElseThrow(() -> new ExamApiException(HttpStatus.NOT_FOUND, "Không tìm thấy đề mẫu id=" + attempt.getMockExamId()));
        Optional<ExamSession> sessionOpt = sessionRepo.findById(attemptId);

        Map<String, String> submittedAnswers;
        if (req != null && req.answers() != null && !req.answers().isEmpty()) {
            submittedAnswers = req.answers();
        } else if (sessionOpt.isPresent()) {
            submittedAnswers = parseAnswersMap(sessionOpt.get().getAnswersJson());
        } else {
            submittedAnswers = Map.of();
        }
        Set<String> flaggedIds = (req != null && req.flaggedQuestionIds() != null)
                ? new HashSet<>(req.flaggedQuestionIds())
                : Set.of();

        LocalDateTime now = LocalDateTime.now();
        boolean expired = sessionOpt.isPresent() && now.isAfter(sessionOpt.get().getEndTime());

        List<Question> questions = loadOrderedQuestions(mockExam.getQuestionIds());
        int totalQuestions = questions.size();
        int totalCorrect = 0;

        answerRepo.deleteByAttemptId(attemptId);
        List<GradedAnswerDetail> details = new ArrayList<>();
        Map<String, int[]> topicCounters = new LinkedHashMap<>();

        for (Question q : questions) {
            String selected = submittedAnswers.get(q.getId());
            if (selected != null) {
                selected = selected.trim();
            }
            String correctAnswer = extractCorrectAnswer(q);
            boolean isCorrect = evaluateAnswer(q.getType(), selected, correctAnswer);
            boolean isFlagged = flaggedIds.contains(q.getId());
            if (isCorrect) {
                totalCorrect++;
            }

            AttemptAnswer ans = new AttemptAnswer();
            ans.setAttemptId(attemptId);
            ans.setQuestionId(q.getId());
            ans.setSectionTag(q.getSectionTag());
            ans.setSelectedOption(selected);
            ans.setIsCorrect(isCorrect);
            ans.setIsFlagged(isFlagged);
            answerRepo.save(ans);

            updateWrongQuestion(attempt.getStudentId(), attempt.getSubjectId(), q, isCorrect);

            if (q.getSectionTag() != null && !q.getSectionTag().isBlank()) {
                int[] counts = topicCounters.computeIfAbsent(q.getSectionTag().trim(), k -> new int[2]);
                counts[0] += 1;
                if (isCorrect) {
                    counts[1] += 1;
                }
            }

            details.add(new GradedAnswerDetail(
                    q.getId(), q.getSectionTag(), q.getContentHtml(),
                    selected, correctAnswer, isCorrect, isFlagged, q.getExplanationHtml()));
        }

        BigDecimal score = totalQuestions == 0
                ? BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.valueOf(totalCorrect)
                        .multiply(BigDecimal.TEN)
                        .divide(BigDecimal.valueOf(totalQuestions), 2, RoundingMode.HALF_UP);

        int durationSeconds = attempt.getStartedAt() != null
                ? (int) Math.max(0L, Duration.between(attempt.getStartedAt(), now).getSeconds())
                : 0;

        attempt.setStatus(expired ? AttemptStatus.EXPIRED : AttemptStatus.SUBMITTED);
        attempt.setScore(score);
        attempt.setTotalCorrect(totalCorrect);
        attempt.setTotalQuestions(totalQuestions);
        attempt.setSubmittedAt(now);
        attempt.setDurationSeconds(durationSeconds);
        ExamAttempt savedAttempt = attemptRepo.save(attempt);

        updateLeaderboard(attempt.getMockExamId(), attempt.getStudentId(), score);
        updateTopicStats(attempt.getStudentId(), attempt.getSubjectId(), topicCounters);
        createExamResultNotification(savedAttempt, mockExam.getTitle());

        sessionOpt.ifPresent(sessionRepo::delete);

        boolean passed = score.compareTo(mockExam.getPassScore()) >= 0;
        return new ExamResultResponse(savedAttempt, mockExam.getTitle(), mockExam.getPassScore(), passed, details);
    }

    // Xem lại kết quả chi tiết kèm đáp án đúng và lời giải cho lượt thi đã nộp
    public ExamResultResponse getAttemptResult(Long attemptId) {
        ExamAttempt attempt = getOwnedAttempt(attemptId);
        if (attempt.getStatus() == AttemptStatus.IN_PROGRESS) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "Lượt thi chưa nộp, chưa thể xem đáp án chi tiết.");
        }
        MockExam mockExam = mockExamRepo.findById(attempt.getMockExamId())
                .orElseThrow(() -> new ExamApiException(HttpStatus.NOT_FOUND, "Không tìm thấy đề mẫu id=" + attempt.getMockExamId()));

        List<AttemptAnswer> answers = answerRepo.findByAttemptId(attemptId);
        List<String> qIds = answers.stream().map(AttemptAnswer::getQuestionId).toList();
        Map<String, Question> questionMap = qIds.isEmpty()
                ? Map.of()
                : questionRepo.findAllById(qIds).stream().collect(Collectors.toMap(Question::getId, q -> q));

        List<GradedAnswerDetail> details = answers.stream()
                .map(a -> {
                    Question q = questionMap.get(a.getQuestionId());
                    String correct = q != null ? extractCorrectAnswer(q) : "";
                    String content = q != null ? q.getContentHtml() : "";
                    String explanation = q != null ? q.getExplanationHtml() : null;
                    return new GradedAnswerDetail(
                            a.getQuestionId(), a.getSectionTag(), content,
                            a.getSelectedOption(), correct,
                            Boolean.TRUE.equals(a.getIsCorrect()),
                            Boolean.TRUE.equals(a.getIsFlagged()),
                            explanation);
                })
                .toList();

        boolean passed = attempt.getScore().compareTo(mockExam.getPassScore()) >= 0;
        return new ExamResultResponse(attempt, mockExam.getTitle(), mockExam.getPassScore(), passed, details);
    }

    // Tạo nhanh đề luyện tập cá nhân từ danh sách câu hay làm sai (user_wrong_questions) của sinh viên hiện tại
    @Transactional
    public MockExam createReviewWrongExam(ReviewWrongRequest req) {
        AuthPrincipal actor = AuthContext.require();
        if (req == null || req.subjectId() == null) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "subjectId là bắt buộc.");
        }
        int limit = (req.limit() != null && req.limit() > 0) ? Math.min(req.limit(), 50) : 10;
        List<String> wrongQuestionIds = wrongRepo
                .findByStudentIdAndSubjectIdOrderByWrongCountDescLastWrongAtDesc(actor.userId(), req.subjectId())
                .stream()
                .limit(limit)
                .map(UserWrongQuestion::getQuestionId)
                .toList();

        if (wrongQuestionIds.isEmpty()) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "Bạn chưa có câu làm sai nào ở môn học này.");
        }

        MockExam exam = new MockExam();
        exam.setTitle(req.title() != null && !req.title().isBlank()
                ? req.title().trim()
                : "Đề ôn tập câu sai - Môn #" + req.subjectId());
        exam.setSubjectId(req.subjectId());
        exam.setExamType(ExamType.PRACTICE);
        exam.setDurationMinutes(req.durationMinutes() != null && req.durationMinutes() >= 1
                ? req.durationMinutes()
                : Math.max(5, wrongQuestionIds.size() * 2));
        exam.setTotalQuestions(wrongQuestionIds.size());
        exam.setPassScore(new BigDecimal("5.00"));
        exam.setIsPublic(false);
        exam.setQuestionIds(serializeObject(wrongQuestionIds));
        exam.setCreatedBy(actor.userId());
        return mockExamRepo.save(exam);
    }

    // Đánh dấu đã đọc toàn bộ thông báo chưa đọc của người dùng hiện tại
    @Transactional
    public int markAllNotificationsRead() {
        Long userId = AuthContext.require().userId();
        List<Notification> unread = notificationRepo.findByUserIdAndIsRead(userId, false);
        for (Notification n : unread) {
            n.setIsRead(true);
        }
        if (!unread.isEmpty()) {
            notificationRepo.saveAll(unread);
        }
        return unread.size();
    }

    // Kiểm tra quyền truy cập lượt thi (chủ lượt thi hoặc TEACHER/ADMIN)
    private ExamAttempt getOwnedAttempt(Long attemptId) {
        ExamAttempt attempt = attemptRepo.findById(attemptId)
                .orElseThrow(() -> new ExamApiException(HttpStatus.NOT_FOUND, "Không tìm thấy lượt thi id=" + attemptId));
        AuthContext.requireSelfOrTeacherOrAdmin(attempt.getStudentId());
        return attempt;
    }

    // Nạp danh sách câu hỏi theo đúng thứ tự UUID trong question_ids JSON
    private List<Question> loadOrderedQuestions(String questionIdsJson) {
        List<String> ids = parseQuestionIds(questionIdsJson);
        if (ids.isEmpty()) {
            return List.of();
        }
        Map<String, Question> byId = questionRepo.findAllById(ids).stream()
                .collect(Collectors.toMap(Question::getId, q -> q));
        List<Question> ordered = new ArrayList<>();
        for (String id : ids) {
            Question q = byId.get(id);
            if (q != null) {
                ordered.add(q);
            }
        }
        return ordered;
    }

    // Ẩn trường correct trong options_json trước khi gửi đề thi xuống client
    private ExamQuestionView toMaskedQuestionView(Question q) {
        String maskedOptions = maskOptionsJson(q.getType(), q.getOptionsJson());
        return new ExamQuestionView(
                q.getId(), q.getSubjectId(), q.getSectionTag(),
                q.getType(), q.getDifficulty(), q.getContentHtml(),
                q.getImageUrl(), maskedOptions);
    }

    // Loại bỏ đáp án đúng khỏi JSON lựa chọn (với FILL_BLANK trả mảng rỗng để tránh lộ từ khóa đáp án)
    private String maskOptionsJson(QuestionType type, String optionsJson) {
        if (type == QuestionType.FILL_BLANK) {
            return "[]";
        }
        if (optionsJson == null || optionsJson.isBlank()) {
            return "[]";
        }
        try {
            List<Map<String, Object>> options = objectMapper.readValue(optionsJson, new TypeReference<>() {});
            List<Map<String, Object>> sanitized = new ArrayList<>();
            for (Map<String, Object> opt : options) {
                Map<String, Object> copy = new LinkedHashMap<>(opt);
                copy.remove("correct");
                copy.remove("isCorrect");
                sanitized.add(copy);
            }
            return objectMapper.writeValueAsString(sanitized);
        } catch (Exception ex) {
            return "[]";
        }
    }

    // Trích xuất đáp án chuẩn từ options_json (SINGLE_CHOICE: key, MULTIPLE_CHOICE: keys sắp xếp, FILL_BLANK: text)
    private String extractCorrectAnswer(Question q) {
        if (q.getOptionsJson() == null || q.getOptionsJson().isBlank()) {
            return "";
        }
        try {
            List<Map<String, Object>> options = objectMapper.readValue(q.getOptionsJson(), new TypeReference<>() {});
            if (q.getType() == QuestionType.FILL_BLANK) {
                for (Map<String, Object> opt : options) {
                    if (isOptionCorrect(opt)) {
                        return String.valueOf(opt.getOrDefault("text", "")).trim();
                    }
                }
                return options.isEmpty() ? "" : String.valueOf(options.get(0).getOrDefault("text", "")).trim();
            }
            List<String> keys = new ArrayList<>();
            for (Map<String, Object> opt : options) {
                if (isOptionCorrect(opt)) {
                    keys.add(String.valueOf(opt.getOrDefault("key", "")).trim().toUpperCase());
                }
            }
            Collections.sort(keys);
            return String.join(",", keys);
        } catch (Exception ex) {
            return "";
        }
    }

    // Đối chiếu đáp án thí sinh chọn với đáp án chuẩn theo từng loại câu hỏi
    private boolean evaluateAnswer(QuestionType type, String selected, String correctAnswer) {
        if (selected == null || selected.isBlank() || correctAnswer == null || correctAnswer.isBlank()) {
            return false;
        }
        if (type == QuestionType.MULTIPLE_CHOICE) {
            return normalizeMultiKeys(selected).equals(normalizeMultiKeys(correctAnswer));
        }
        return selected.trim().equalsIgnoreCase(correctAnswer.trim());
    }

    // Chuẩn hóa chuỗi nhiều đáp án (ví dụ "c, a" -> "A,C") để so sánh không phân biệt thứ tự
    private String normalizeMultiKeys(String raw) {
        return Arrays.stream(raw.split(","))
                .map(s -> s.trim().toUpperCase())
                .filter(s -> !s.isEmpty())
                .distinct()
                .sorted()
                .collect(Collectors.joining(","));
    }

    // Cập nhật bảng câu làm sai user_wrong_questions sau mỗi câu đã chấm
    private void updateWrongQuestion(Long studentId, Long subjectId, Question q, boolean isCorrect) {
        Optional<UserWrongQuestion> existingOpt = wrongRepo.findByStudentIdAndQuestionId(studentId, q.getId());
        if (!isCorrect) {
            UserWrongQuestion wrong = existingOpt.orElseGet(() -> {
                UserWrongQuestion created = new UserWrongQuestion();
                created.setStudentId(studentId);
                created.setSubjectId(subjectId);
                created.setSectionTag(q.getSectionTag());
                created.setQuestionId(q.getId());
                created.setWrongCount(0);
                created.setConsecutiveCorrect(0);
                return created;
            });
            wrong.setWrongCount((wrong.getWrongCount() == null ? 0 : wrong.getWrongCount()) + 1);
            wrong.setConsecutiveCorrect(0);
            wrongRepo.save(wrong);
        } else if (existingOpt.isPresent()) {
            UserWrongQuestion wrong = existingOpt.get();
            wrong.setConsecutiveCorrect((wrong.getConsecutiveCorrect() == null ? 0 : wrong.getConsecutiveCorrect()) + 1);
            wrongRepo.save(wrong);
        }
    }

    // Cập nhật điểm cao nhất trên bảng xếp hạng exam_leaderboard
    private void updateLeaderboard(String mockExamId, Long studentId, BigDecimal score) {
        Optional<ExamLeaderboard> existingOpt = leaderboardRepo.findByMockExamIdAndStudentId(mockExamId, studentId);
        if (existingOpt.isPresent()) {
            ExamLeaderboard entry = existingOpt.get();
            if (score.compareTo(entry.getBestScore()) > 0) {
                entry.setBestScore(score);
                leaderboardRepo.save(entry);
            }
        } else {
            ExamLeaderboard entry = new ExamLeaderboard();
            entry.setMockExamId(mockExamId);
            entry.setStudentId(studentId);
            entry.setBestScore(score);
            leaderboardRepo.save(entry);
        }
    }

    // Cộng dồn số câu làm và số câu đúng theo từng chuyên đề trong user_topic_stats
    private void updateTopicStats(Long studentId, Long subjectId, Map<String, int[]> topicCounters) {
        for (Map.Entry<String, int[]> entry : topicCounters.entrySet()) {
            String sectionTag = entry.getKey();
            int attemptedDelta = entry.getValue()[0];
            int correctDelta = entry.getValue()[1];

            UserTopicStat stat = topicStatRepo
                    .findByStudentIdAndSubjectIdAndSectionTag(studentId, subjectId, sectionTag)
                    .orElseGet(() -> {
                        UserTopicStat created = new UserTopicStat();
                        created.setStudentId(studentId);
                        created.setSubjectId(subjectId);
                        created.setSectionTag(sectionTag);
                        created.setTotalAttempted(0);
                        created.setTotalCorrect(0);
                        created.setAccuracyRate(BigDecimal.ZERO);
                        return created;
                    });
            int totalAttempted = stat.getTotalAttempted() + attemptedDelta;
            int totalCorrect = stat.getTotalCorrect() + correctDelta;
            BigDecimal accuracy = totalAttempted == 0
                    ? BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP)
                    : BigDecimal.valueOf(totalCorrect)
                            .multiply(BigDecimal.valueOf(100))
                            .divide(BigDecimal.valueOf(totalAttempted), 2, RoundingMode.HALF_UP);
            stat.setTotalAttempted(totalAttempted);
            stat.setTotalCorrect(totalCorrect);
            stat.setAccuracyRate(accuracy);
            topicStatRepo.save(stat);
        }
    }

    // Tạo thông báo kết quả thi (EXAM_RESULT) gửi cho sinh viên ngay sau khi nộp bài
    private void createExamResultNotification(ExamAttempt attempt, String examTitle) {
        Notification notification = new Notification();
        notification.setUserId(attempt.getStudentId());
        notification.setTitle("Kết quả " + examTitle);
        notification.setMessage("Bạn đạt " + attempt.getScore() + " điểm (" + attempt.getTotalCorrect()
                + "/" + attempt.getTotalQuestions() + " câu đúng).");
        notification.setType(NotificationType.EXAM_RESULT);
        notification.setReferenceId(String.valueOf(attempt.getId()));
        notification.setIsRead(false);
        notificationRepo.save(notification);
    }

    private boolean isOptionCorrect(Map<String, Object> opt) {
        Object val = opt.containsKey("correct") ? opt.get("correct") : opt.get("isCorrect");
        return Boolean.TRUE.equals(val) || "true".equalsIgnoreCase(String.valueOf(val));
    }

    private List<String> parseQuestionIds(String json) {
        if (json == null || json.isBlank()) {
            return List.of();
        }
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception ex) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "question_ids không đúng định dạng mảng JSON.");
        }
    }

    private Map<String, String> parseAnswersMap(String json) {
        if (json == null || json.isBlank()) {
            return Map.of();
        }
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception ex) {
            throw new ExamApiException(HttpStatus.BAD_REQUEST, "answersJson không đúng định dạng JSON object.");
        }
    }

    private String serializeMap(Map<String, String> map) {
        return serializeObject(map);
    }

    private String serializeObject(Object obj) {
        try {
            return objectMapper.writeValueAsString(obj);
        } catch (Exception ex) {
            throw new ExamApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Không thể chuyển đổi dữ liệu JSON.");
        }
    }
}
