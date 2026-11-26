package tw.crayonforest.line;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import java.time.Instant;

/** 每筆報名、每種通知只會有一筆，資料庫唯一鍵擋住重複推播。 */
@Entity
public class Notification {

    enum Status { SENT, SKIPPED, FAILED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    Long id;

    Long enrollmentId;
    String kind;

    @Enumerated(EnumType.STRING)
    Status status;

    /** LINE 的 X-Line-Retry-Key：重試時帶同一個，LINE 不會重複發送。 */
    String retryKey;

    String error;
    Instant createdAt;
}
