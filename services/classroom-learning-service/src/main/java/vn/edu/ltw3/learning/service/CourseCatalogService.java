package vn.edu.ltw3.learning.service;

import java.math.BigDecimal;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import vn.edu.ltw3.learning.config.LearningApiException;
import vn.edu.ltw3.learning.entity.*;
import vn.edu.ltw3.learning.repository.*;

// Dịch vụ CRUD cho Môn học (subjects), Lớp học (classrooms), Thành viên (classroom_members) và Chương (sections)
@Service
public class CourseCatalogService {

    private final SubjectRepository subjectRepo;
    private final ClassroomRepository classroomRepo;
    private final ClassroomMemberRepository memberRepo;
    private final SectionRepository sectionRepo;

    public CourseCatalogService(
            SubjectRepository subjectRepo,
            ClassroomRepository classroomRepo,
            ClassroomMemberRepository memberRepo,
            SectionRepository sectionRepo
    ) {
        this.subjectRepo = subjectRepo;
        this.classroomRepo = classroomRepo;
        this.memberRepo = memberRepo;
        this.sectionRepo = sectionRepo;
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

    // Tạo môn học mới và kiểm tra trùng mã môn (code)
    public Subject createSubject(Subject payload) {
        if (payload.getCode() == null || payload.getCode().isBlank() || payload.getName() == null || payload.getName().isBlank()) {
            throw new LearningApiException(HttpStatus.BAD_REQUEST, "Mã môn và tên môn học là bắt buộc.");
        }
        String code = payload.getCode().trim().toUpperCase();
        if (subjectRepo.existsByCode(code)) {
            throw new LearningApiException(HttpStatus.CONFLICT, "Mã môn học đã tồn tại: " + code);
        }
        payload.setId(null);
        payload.setCode(code);
        payload.setName(payload.getName().trim());
        return subjectRepo.save(payload);
    }

    // Cập nhật thông tin môn học theo id
    public Subject updateSubject(Long id, Subject payload) {
        Subject current = getSubject(id);
        if (payload.getCode() != null && !payload.getCode().isBlank()) {
            String code = payload.getCode().trim().toUpperCase();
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

    // Xóa môn học theo id
    public void deleteSubject(Long id) {
        subjectRepo.delete(getSubject(id));
    }

    // --- Classrooms ---
    // Lấy danh sách lớp học (hỗ trợ lọc theo joinCode, subjectId hoặc teacherId)
    public List<Classroom> listClassrooms(Long subjectId, Long teacherId, String joinCode) {
        if (joinCode != null && !joinCode.isBlank()) {
            return classroomRepo.findByJoinCode(joinCode.trim().toUpperCase()).map(List::of).orElse(List.of());
        }
        if (subjectId != null) {
            return classroomRepo.findBySubjectId(subjectId);
        }
        if (teacherId != null) {
            return classroomRepo.findByTeacherId(teacherId);
        }
        return classroomRepo.findAll();
    }

    // Lấy chi tiết một lớp học theo id
    public Classroom getClassroom(Long id) {
        return classroomRepo.findById(id)
                .orElseThrow(() -> new LearningApiException(HttpStatus.NOT_FOUND, "Không tìm thấy lớp học id=" + id));
    }

    // Tạo lớp học mới (kiểm tra môn học tồn tại và trùng mã tham gia joinCode)
    public Classroom createClassroom(Classroom payload) {
        if (payload.getSubjectId() == null || payload.getTeacherId() == null
                || payload.getName() == null || payload.getName().isBlank()
                || payload.getJoinCode() == null || payload.getJoinCode().isBlank()) {
            throw new LearningApiException(HttpStatus.BAD_REQUEST, "subjectId, teacherId, name và joinCode là bắt buộc.");
        }
        getSubject(payload.getSubjectId());
        String joinCode = payload.getJoinCode().trim().toUpperCase();
        if (classroomRepo.existsByJoinCode(joinCode)) {
            throw new LearningApiException(HttpStatus.CONFLICT, "Mã tham gia lớp đã tồn tại: " + joinCode);
        }
        payload.setId(null);
        payload.setJoinCode(joinCode);
        payload.setName(payload.getName().trim());
        return classroomRepo.save(payload);
    }

    // Cập nhật thông tin lớp học theo id
    public Classroom updateClassroom(Long id, Classroom payload) {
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
            String joinCode = payload.getJoinCode().trim().toUpperCase();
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

    // Xóa lớp học theo id
    public void deleteClassroom(Long id) {
        classroomRepo.delete(getClassroom(id));
    }

    // --- Classroom Members ---
    // Lấy danh sách thành viên lớp (lọc theo classroomId, studentId, status)
    public List<ClassroomMember> listMembers(Long classroomId, Long studentId, MemberStatus status) {
        if (classroomId != null && status != null) {
            return memberRepo.findByClassroomIdAndStatus(classroomId, status);
        }
        if (classroomId != null) {
            return memberRepo.findByClassroomId(classroomId);
        }
        if (studentId != null) {
            return memberRepo.findByStudentId(studentId);
        }
        return memberRepo.findAll();
    }

    // Lấy chi tiết thành viên lớp theo id
    public ClassroomMember getMember(Long id) {
        return memberRepo.findById(id)
                .orElseThrow(() -> new LearningApiException(HttpStatus.NOT_FOUND, "Không tìm thấy thành viên lớp id=" + id));
    }

    // Thêm sinh viên vào lớp học
    public ClassroomMember createMember(ClassroomMember payload) {
        if (payload.getClassroomId() == null || payload.getStudentId() == null) {
            throw new LearningApiException(HttpStatus.BAD_REQUEST, "classroomId và studentId là bắt buộc.");
        }
        getClassroom(payload.getClassroomId());
        payload.setId(null);
        if (payload.getProgressPercent() == null) {
            payload.setProgressPercent(BigDecimal.ZERO);
        }
        return memberRepo.save(payload);
    }

    // Cập nhật trạng thái duyệt (PENDING/APPROVED/BLOCKED) hoặc phần trăm tiến độ
    public ClassroomMember updateMember(Long id, ClassroomMember payload) {
        ClassroomMember current = getMember(id);
        if (payload.getStatus() != null) {
            current.setStatus(payload.getStatus());
        }
        if (payload.getProgressPercent() != null) {
            current.setProgressPercent(payload.getProgressPercent());
        }
        return memberRepo.save(current);
    }

    // Xóa thành viên khỏi lớp học
    public void deleteMember(Long id) {
        memberRepo.delete(getMember(id));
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

    // Tạo chương học mới thuộc một lớp học
    public Section createSection(Section payload) {
        if (payload.getClassroomId() == null || payload.getTitle() == null || payload.getTitle().isBlank()) {
            throw new LearningApiException(HttpStatus.BAD_REQUEST, "classroomId và title là bắt buộc.");
        }
        getClassroom(payload.getClassroomId());
        payload.setId(null);
        payload.setTitle(payload.getTitle().trim());
        return sectionRepo.save(payload);
    }

    // Cập nhật tiêu đề hoặc thứ tự chương học
    public Section updateSection(Long id, Section payload) {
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

    // Xóa chương học theo id
    public void deleteSection(Long id) {
        sectionRepo.delete(getSection(id));
    }
}
