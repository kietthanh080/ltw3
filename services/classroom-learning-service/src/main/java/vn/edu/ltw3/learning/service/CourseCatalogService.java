package vn.edu.ltw3.learning.service;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.regex.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import vn.edu.ltw3.learning.client.AuthServiceClient;
import vn.edu.ltw3.learning.config.AuthContext;
import vn.edu.ltw3.learning.config.AuthPrincipal;
import vn.edu.ltw3.learning.config.LearningApiException;
import vn.edu.ltw3.learning.dto.UserSummaryDto;
import vn.edu.ltw3.learning.entity.*;
import vn.edu.ltw3.learning.repository.*;

// Dịch vụ CRUD cho Môn học (subjects), Lớp học (classrooms), Thành viên (classroom_members) và Chương (sections)
@Service
public class CourseCatalogService {

    private static final Pattern SUBJECT_CODE_PATTERN = Pattern.compile("^[A-Za-z0-9_-]{2,50}$");
    private static final Pattern JOIN_CODE_PATTERN = Pattern.compile("^[A-Za-z0-9]{4,10}$");

    private final SubjectRepository subjectRepo;
    private final ClassroomRepository classroomRepo;
    private final ClassroomMemberRepository memberRepo;
    private final SectionRepository sectionRepo;
    private final AuthServiceClient authClient;

    public CourseCatalogService(
            SubjectRepository subjectRepo,
            ClassroomRepository classroomRepo,
            ClassroomMemberRepository memberRepo,
            SectionRepository sectionRepo,
            AuthServiceClient authClient
    ) {
        this.subjectRepo = subjectRepo;
        this.classroomRepo = classroomRepo;
        this.memberRepo = memberRepo;
        this.sectionRepo = sectionRepo;
        this.authClient = authClient;
    }

    // --- Subjects ---
    // Lấy danh sách toàn bộ môn học
    public List<Subject> listSubjects() {
        return subjectRepo.findAll();
    }

    // Lấy chi tiết một môn học theo id
    public Subject getSubject(Long id) {
        return subjectRepo.findById(id)
                .orElseThrow(() -> new LearningApiException(HttpStatus.NOT_FOUND, "Không tìm thấy môn học id=" + id));
    }

    // Tạo môn học mới (chỉ TEACHER/ADMIN) và kiểm tra định dạng + trùng mã môn
    public Subject createSubject(Subject payload) {
        AuthContext.requireTeacherOrAdmin();
        if (payload.getCode() == null || payload.getCode().isBlank() || payload.getName() == null || payload.getName().isBlank()) {
            throw new LearningApiException(HttpStatus.BAD_REQUEST, "Mã môn và tên môn học là bắt buộc.");
        }
        String code = validateSubjectCode(payload.getCode());
        if (subjectRepo.existsByCode(code)) {
            throw new LearningApiException(HttpStatus.CONFLICT, "Mã môn học đã tồn tại: " + code);
        }
        payload.setId(null);
        payload.setCode(code);
        payload.setName(payload.getName().trim());
        return subjectRepo.save(payload);
    }

    // Cập nhật thông tin môn học theo id (chỉ TEACHER/ADMIN)
    public Subject updateSubject(Long id, Subject payload) {
        AuthContext.requireTeacherOrAdmin();
        Subject current = getSubject(id);
        if (payload.getCode() != null && !payload.getCode().isBlank()) {
            String code = validateSubjectCode(payload.getCode());
            subjectRepo.findByCode(code).filter(s -> !s.getId().equals(id)).ifPresent(s -> {
                throw new LearningApiException(HttpStatus.CONFLICT, "Mã môn học đã tồn tại: " + code);
            });
            current.setCode(code);
        }
        if (payload.getName() != null && !payload.getName().isBlank()) {
            current.setName(payload.getName().trim());
        }
        if (payload.getDescription() != null) {
            current.setDescription(payload.getDescription());
        }
        if (payload.getThumbnailUrl() != null) {
            current.setThumbnailUrl(payload.getThumbnailUrl());
        }
        return subjectRepo.save(current);
    }

    // Xóa môn học theo id (chỉ TEACHER/ADMIN)
    public void deleteSubject(Long id) {
        AuthContext.requireTeacherOrAdmin();
        subjectRepo.delete(getSubject(id));
    }

    // --- Classrooms ---
    // Lấy danh sách lớp học (hỗ trợ lọc theo joinCode, subjectId hoặc teacherId) kèm tên giảng viên từ auth-user-service
    public List<Classroom> listClassrooms(Long subjectId, Long teacherId, String joinCode) {
        List<Classroom> result;
        if (joinCode != null && !joinCode.isBlank()) {
            result = classroomRepo.findByJoinCode(joinCode.trim().toUpperCase()).map(List::of).orElse(List.of());
        } else if (subjectId != null) {
            result = classroomRepo.findBySubjectId(subjectId);
        } else if (teacherId != null) {
            result = classroomRepo.findByTeacherId(teacherId);
        } else {
            result = classroomRepo.findAll();
        }
        return enrichClassrooms(result);
    }

    // Lấy chi tiết một lớp học theo id kèm tên giảng viên từ auth-user-service
    public Classroom getClassroom(Long id) {
        Classroom classroom = classroomRepo.findById(id)
                .orElseThrow(() -> new LearningApiException(HttpStatus.NOT_FOUND, "Không tìm thấy lớp học id=" + id));
        enrichClassrooms(List.of(classroom));
        return classroom;
    }

    // Tạo lớp học mới (chỉ TEACHER/ADMIN, kiểm tra môn học tồn tại và định dạng/trùng mã joinCode)
    public Classroom createClassroom(Classroom payload) {
        AuthContext.requireTeacherOrAdmin();
        if (payload.getSubjectId() == null || payload.getTeacherId() == null
                || payload.getName() == null || payload.getName().isBlank()
                || payload.getJoinCode() == null || payload.getJoinCode().isBlank()) {
            throw new LearningApiException(HttpStatus.BAD_REQUEST, "subjectId, teacherId, name và joinCode là bắt buộc.");
        }
        getSubject(payload.getSubjectId());
        String joinCode = validateJoinCode(payload.getJoinCode());
        if (classroomRepo.existsByJoinCode(joinCode)) {
            throw new LearningApiException(HttpStatus.CONFLICT, "Mã tham gia lớp đã tồn tại: " + joinCode);
        }
        payload.setId(null);
        payload.setJoinCode(joinCode);
        payload.setName(payload.getName().trim());
        return classroomRepo.save(payload);
    }

    // Cập nhật thông tin lớp học theo id (chỉ TEACHER/ADMIN)
    public Classroom updateClassroom(Long id, Classroom payload) {
        AuthContext.requireTeacherOrAdmin();
        Classroom current = getClassroom(id);
        if (payload.getSubjectId() != null) {
            getSubject(payload.getSubjectId());
            current.setSubjectId(payload.getSubjectId());
        }
        if (payload.getTeacherId() != null) {
            current.setTeacherId(payload.getTeacherId());
        }
        if (payload.getName() != null && !payload.getName().isBlank()) {
            current.setName(payload.getName().trim());
        }
        if (payload.getJoinCode() != null && !payload.getJoinCode().isBlank()) {
            String joinCode = validateJoinCode(payload.getJoinCode());
            classroomRepo.findByJoinCode(joinCode).filter(c -> !c.getId().equals(id)).ifPresent(c -> {
                throw new LearningApiException(HttpStatus.CONFLICT, "Mã tham gia lớp đã tồn tại: " + joinCode);
            });
            current.setJoinCode(joinCode);
        }
        if (payload.getDescription() != null) {
            current.setDescription(payload.getDescription());
        }
        if (payload.getIsActive() != null) {
            current.setIsActive(payload.getIsActive());
        }
        return classroomRepo.save(current);
    }

    // Xóa lớp học theo id (chỉ TEACHER/ADMIN)
    public void deleteClassroom(Long id) {
        AuthContext.requireTeacherOrAdmin();
        classroomRepo.delete(getClassroom(id));
    }

    // --- Classroom Members ---
    // Lấy danh sách thành viên lớp (TEACHER/ADMIN xem tất cả; STUDENT chỉ xem bản ghi của chính mình) kèm tên/email sinh viên
    public List<ClassroomMember> listMembers(Long classroomId, Long studentId, MemberStatus status) {
        AuthPrincipal actor = AuthContext.require();
        List<ClassroomMember> result;
        if (!actor.isTeacherOrAdmin()) {
            if (studentId != null && !actor.userId().equals(studentId)) {
                throw new LearningApiException(HttpStatus.FORBIDDEN, "Sinh viên chỉ được xem thông tin tham gia lớp của chính mình.");
            }
            result = memberRepo.findByStudentId(actor.userId()).stream()
                    .filter(m -> classroomId == null || classroomId.equals(m.getClassroomId()))
                    .filter(m -> status == null || status == m.getStatus())
                    .toList();
        } else if (classroomId != null && status != null) {
            result = memberRepo.findByClassroomIdAndStatus(classroomId, status);
        } else if (classroomId != null) {
            result = memberRepo.findByClassroomId(classroomId);
        } else if (studentId != null) {
            result = memberRepo.findByStudentId(studentId);
        } else {
            result = memberRepo.findAll();
        }
        return enrichMembers(result);
    }

    // Lấy chi tiết thành viên lớp theo id (TEACHER/ADMIN hoặc chính sinh viên đó) kèm tên/email sinh viên
    public ClassroomMember getMember(Long id) {
        ClassroomMember member = memberRepo.findById(id)
                .orElseThrow(() -> new LearningApiException(HttpStatus.NOT_FOUND, "Không tìm thấy thành viên lớp id=" + id));
        AuthContext.requireSelfOrTeacherOrAdmin(member.getStudentId());
        enrichMembers(List.of(member));
        return member;
    }

    // Thêm sinh viên vào lớp (STUDENT chỉ được tự đăng ký ở trạng thái PENDING; TEACHER/ADMIN thêm tùy ý)
    public ClassroomMember createMember(ClassroomMember payload) {
        AuthPrincipal actor = AuthContext.require();
        if (payload.getClassroomId() == null) {
            throw new LearningApiException(HttpStatus.BAD_REQUEST, "classroomId là bắt buộc.");
        }
        getClassroom(payload.getClassroomId());
        payload.setId(null);

        if (!actor.isTeacherOrAdmin()) {
            if (payload.getStudentId() != null && !actor.userId().equals(payload.getStudentId())) {
                throw new LearningApiException(HttpStatus.FORBIDDEN, "Sinh viên chỉ có thể gửi yêu cầu tham gia lớp cho chính mình.");
            }
            payload.setStudentId(actor.userId());
            payload.setStatus(MemberStatus.PENDING);
            payload.setProgressPercent(BigDecimal.ZERO);
            return memberRepo.save(payload);
        }

        if (payload.getStudentId() == null) {
            throw new LearningApiException(HttpStatus.BAD_REQUEST, "studentId là bắt buộc.");
        }
        BigDecimal progress = payload.getProgressPercent() != null ? payload.getProgressPercent() : BigDecimal.ZERO;
        validateProgressPercent(progress);
        payload.setProgressPercent(progress);
        return memberRepo.save(payload);
    }

    // Cập nhật trạng thái duyệt hoặc tiến độ lớp (chỉ TEACHER/ADMIN)
    public ClassroomMember updateMember(Long id, ClassroomMember payload) {
        AuthContext.requireTeacherOrAdmin();
        ClassroomMember current = memberRepo.findById(id)
                .orElseThrow(() -> new LearningApiException(HttpStatus.NOT_FOUND, "Không tìm thấy thành viên lớp id=" + id));
        if (payload.getStatus() != null) {
            current.setStatus(payload.getStatus());
        }
        if (payload.getProgressPercent() != null) {
            validateProgressPercent(payload.getProgressPercent());
            current.setProgressPercent(payload.getProgressPercent());
        }
        return memberRepo.save(current);
    }

    // Xóa thành viên khỏi lớp học (chỉ TEACHER/ADMIN)
    public void deleteMember(Long id) {
        AuthContext.requireTeacherOrAdmin();
        ClassroomMember current = memberRepo.findById(id)
                .orElseThrow(() -> new LearningApiException(HttpStatus.NOT_FOUND, "Không tìm thấy thành viên lớp id=" + id));
        memberRepo.delete(current);
    }

    // --- Sections ---
    // Lấy danh sách chương học (sắp xếp theo orderIndex nếu lọc theo classroomId)
    public List<Section> listSections(Long classroomId) {
        if (classroomId != null) {
            return sectionRepo.findByClassroomIdOrderByOrderIndexAsc(classroomId);
        }
        return sectionRepo.findAll();
    }

    // Lấy chi tiết chương học theo id
    public Section getSection(Long id) {
        return sectionRepo.findById(id)
                .orElseThrow(() -> new LearningApiException(HttpStatus.NOT_FOUND, "Không tìm thấy chương học id=" + id));
    }

    // Tạo chương học mới thuộc một lớp học (chỉ TEACHER/ADMIN)
    public Section createSection(Section payload) {
        AuthContext.requireTeacherOrAdmin();
        if (payload.getClassroomId() == null || payload.getTitle() == null || payload.getTitle().isBlank()) {
            throw new LearningApiException(HttpStatus.BAD_REQUEST, "classroomId và title là bắt buộc.");
        }
        getClassroom(payload.getClassroomId());
        payload.setId(null);
        payload.setTitle(payload.getTitle().trim());
        return sectionRepo.save(payload);
    }

    // Cập nhật tiêu đề hoặc thứ tự chương học (chỉ TEACHER/ADMIN)
    public Section updateSection(Long id, Section payload) {
        AuthContext.requireTeacherOrAdmin();
        Section current = getSection(id);
        if (payload.getClassroomId() != null) {
            getClassroom(payload.getClassroomId());
            current.setClassroomId(payload.getClassroomId());
        }
        if (payload.getTitle() != null && !payload.getTitle().isBlank()) {
            current.setTitle(payload.getTitle().trim());
        }
        if (payload.getOrderIndex() != null) {
            current.setOrderIndex(payload.getOrderIndex());
        }
        return sectionRepo.save(current);
    }

    // Xóa chương học theo id (chỉ TEACHER/ADMIN)
    public void deleteSection(Long id) {
        AuthContext.requireTeacherOrAdmin();
        sectionRepo.delete(getSection(id));
    }

    // Kiểm tra mã môn học hợp lệ (2-50 ký tự chữ, số, _, -)
    private String validateSubjectCode(String rawCode) {
        String normalized = rawCode.trim().toUpperCase();
        if (!SUBJECT_CODE_PATTERN.matcher(normalized).matches()) {
            throw new LearningApiException(HttpStatus.BAD_REQUEST, "Mã môn học (code) dài 2-50 ký tự, không chứa khoảng trắng.");
        }
        return normalized;
    }

    // Kiểm tra mã tham gia lớp hợp lệ (4-10 ký tự chữ/số)
    private String validateJoinCode(String rawJoinCode) {
        String normalized = rawJoinCode.trim().toUpperCase();
        if (!JOIN_CODE_PATTERN.matcher(normalized).matches()) {
            throw new LearningApiException(HttpStatus.BAD_REQUEST, "Mã tham gia lớp (joinCode) phải dài 4-10 ký tự chữ hoặc số.");
        }
        return normalized;
    }

    // Kiểm tra phần trăm tiến độ nằm trong khoảng [0, 100]
    private void validateProgressPercent(BigDecimal progress) {
        if (progress.compareTo(BigDecimal.ZERO) < 0 || progress.compareTo(new BigDecimal("100")) > 0) {
            throw new LearningApiException(HttpStatus.BAD_REQUEST, "progressPercent phải nằm trong khoảng từ 0 đến 100.");
        }
    }

    // Ghép tên và email giảng viên từ auth-user-service vào danh sách lớp học
    private List<Classroom> enrichClassrooms(List<Classroom> classrooms) {
        if (classrooms == null || classrooms.isEmpty()) {
            return classrooms;
        }
        List<Long> teacherIds = classrooms.stream()
                .map(Classroom::getTeacherId)
                .filter(Objects::nonNull)
                .distinct()
                .toList();
        Map<Long, UserSummaryDto> users = authClient.getUsersByIds(teacherIds);
        for (Classroom classroom : classrooms) {
            UserSummaryDto teacher = users.get(classroom.getTeacherId());
            if (teacher != null) {
                classroom.setTeacherName(teacher.fullName());
                classroom.setTeacherEmail(teacher.email());
            }
        }
        return classrooms;
    }

    // Ghép tên, email và ảnh đại diện sinh viên từ auth-user-service vào danh sách thành viên lớp
    private List<ClassroomMember> enrichMembers(List<ClassroomMember> members) {
        if (members == null || members.isEmpty()) {
            return members;
        }
        List<Long> studentIds = members.stream()
                .map(ClassroomMember::getStudentId)
                .filter(Objects::nonNull)
                .distinct()
                .toList();
        Map<Long, UserSummaryDto> users = authClient.getUsersByIds(studentIds);
        for (ClassroomMember member : members) {
            UserSummaryDto student = users.get(member.getStudentId());
            if (student != null) {
                member.setStudentName(student.fullName());
                member.setStudentEmail(student.email());
                member.setStudentAvatarUrl(student.avatarUrl());
            }
        }
        return members;
    }
}
