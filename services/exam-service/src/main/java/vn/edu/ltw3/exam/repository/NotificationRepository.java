package vn.edu.ltw3.exam.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import vn.edu.ltw3.exam.entity.Notification;

public interface NotificationRepository extends JpaRepository<Notification, Long> {
    List<Notification> findByUserIdOrderByCreatedAtDesc(Long userId);
    List<Notification> findByUserIdAndIsReadOrderByCreatedAtDesc(Long userId, Boolean isRead);
    List<Notification> findByUserIdAndIsRead(Long userId, Boolean isRead);
}
