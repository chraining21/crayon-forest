package tw.crayonforest.line;

import java.time.Clock;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionalEventListener;
import tw.crayonforest.catalog.CourseRepository;
import tw.crayonforest.enrollment.Enrollment;
import tw.crayonforest.enrollment.EnrollmentRepository;
import tw.crayonforest.enrollment.StatusChanged;

/**
 * 狀態改變「確定寫進資料庫之後」才發 LINE，避免交易回滾了卻已經通知家長。
 * 沒綁 LINE 或沒設定 token 時記成 SKIPPED，不影響報名流程。
 */
@Component
class Notifier {

    private static final Logger log = LoggerFactory.getLogger(Notifier.class);
    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("M/d").withZone(ZoneId.of("Asia/Taipei"));

    private final NotificationRepository notifications;
    private final EnrollmentRepository enrollments;
    private final CourseRepository courses;
    private final LineClient line;
    private final Clock clock;

    Notifier(NotificationRepository notifications, EnrollmentRepository enrollments, CourseRepository courses,
             LineClient line, Clock clock) {
        this.notifications = notifications;
        this.enrollments = enrollments;
        this.courses = courses;
        this.line = line;
        this.clock = clock;
    }

    @TransactionalEventListener
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void on(StatusChanged event) {
        enrollments.findById(event.enrollmentId()).ifPresent(e -> send(e, event.to().name()));
    }

    void send(Enrollment e, String kind) {
        if (notifications.existsByEnrollmentIdAndKind(e.getId(), kind)) {
            return;
        }
        Notification n = new Notification();
        n.enrollmentId = e.getId();
        n.kind = kind;
        n.retryKey = UUID.randomUUID().toString();
        n.createdAt = clock.instant();

        String text = message(e, kind);
        if (text == null || e.getLineUserId() == null || !line.enabled()) {
            n.status = Notification.Status.SKIPPED;
            log.info("LINE push skipped for enrollment {} {} (bound: {}, token configured: {})",
                    e.getId(), kind, e.getLineUserId() != null, line.enabled());
        } else {
            try {
                line.push(e.getLineUserId(), text, n.retryKey);
                n.status = Notification.Status.SENT;
                log.info("LINE push sent: enrollment {} {}", e.getId(), kind);
            } catch (RuntimeException ex) {
                n.status = Notification.Status.FAILED;
                n.error = truncate(ex.getMessage());
                log.warn("LINE push failed for enrollment {}: {}", e.getId(), ex.getMessage());
            }
        }
        try {
            notifications.saveAndFlush(n);
        } catch (DataIntegrityViolationException dup) {
            // 另一個執行緒同時寫了同一種通知：唯一鍵擋下，忽略即可
        }
    }

    private String message(Enrollment e, String kind) {
        String course = courses.findById(e.getCourseId()).map(c -> c.getName() + "（" + c.getSchedule() + "）").orElse("美術課");
        return switch (kind) {
            case "PAID" -> "【蠟筆森林】報名成功\n" + e.getChildName() + "・" + course
                    + "\n已收到款項 NT$ " + e.getTotal() + "\n開課前一天會再提醒你，有問題直接回覆這則訊息喔！";
            case "OVERDUE" -> "【蠟筆森林】繳費提醒\n" + e.getChildName() + "・" + course
                    + "\n還有 NT$ " + e.getTotal() + " 尚未繳費（期限 " + DATE.format(e.getDueAt())
                    + "），名額會再幫你保留幾天。";
            case "REFUNDED" -> "【蠟筆森林】退費完成\n" + e.getChildName() + "・" + course
                    + "\n退款 NT$ " + e.getTotal() + " 會依原付款方式退回。";
            case "BOUND" -> "【蠟筆森林】LINE 綁定成功\n之後" + e.getChildName() + "的上課提醒和繳費通知都會傳到這裡。";
            default -> null;
        };
    }

    private static String truncate(String s) {
        return s == null ? null : s.length() > 300 ? s.substring(0, 300) : s;
    }
}
