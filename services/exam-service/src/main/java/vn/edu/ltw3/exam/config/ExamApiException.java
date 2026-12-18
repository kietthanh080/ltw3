package vn.edu.ltw3.exam.config;

import org.springframework.http.HttpStatus;

public class ExamApiException extends RuntimeException {

    private final HttpStatus status;

    public ExamApiException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public HttpStatus getStatus() {
        return status;
    }
}
