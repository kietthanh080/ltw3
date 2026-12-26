package vn.edu.ltw3.exam.client;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import vn.edu.ltw3.exam.config.ExamApiException;
import vn.edu.ltw3.exam.dto.MembershipCheckDto;

// Client gọi nội bộ sang classroom-learning-service (8082) bằng Spring RestClient để kiểm tra sinh viên đã APPROVED trong lớp chưa
@Component
public class LearningServiceClient {

    private final RestClient learningRestClient;

    public LearningServiceClient(@Qualifier("learningRestClient") RestClient learningRestClient) {
        this.learningRestClient = learningRestClient;
    }

    // Kiểm tra sinh viên có thuộc lớp học với trạng thái APPROVED trước khi bắt đầu làm bài thi theo lịch lớp
    public MembershipCheckDto checkStudentApproved(Long classroomId, Long studentId) {
        try {
            return learningRestClient.get()
                    .uri("/internal/classrooms/{classroomId}/members/{studentId}/approved", classroomId, studentId)
                    .retrieve()
                    .body(MembershipCheckDto.class);
        } catch (RestClientException ex) {
            throw new ExamApiException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Không thể kết nối tới classroom-learning-service để kiểm tra quyền tham gia lớp."
            );
        }
    }
}
