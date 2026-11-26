package tw.crayonforest.enrollment;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Embeddable;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Version;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import tw.crayonforest.common.ApiException;

@Entity
public class Enrollment {

    @Embeddable
    public record AddOnSnapshot(
            @Column(name = "add_on_id") Long addOnId,
            @Column(name = "name_snapshot") String name,
            @Column(name = "price_snapshot") int price) {}

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    Long id;

    String token;
    String childName;
    int childAge;
    String parentName;
    String phone;
    Long courseId;
    Long planId;
    String planName;
    boolean siblingDiscount;
    int total;

    @Enumerated(EnumType.STRING)
    EnrollmentStatus status;

    Instant dueAt;
    String lineBindCode;
    String lineUserId;

    @Version
    long version;

    Instant createdAt;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "enrollment_add_on", joinColumns = @JoinColumn(name = "enrollment_id"))
    List<AddOnSnapshot> addOns = new ArrayList<>();

    /** 唯一能改狀態的地方：不合狀態機就丟 409。 */
    void moveTo(EnrollmentStatus to) {
        if (!status.canMoveTo(to)) {
            throw ApiException.conflict("ILLEGAL_TRANSITION",
                    "目前是「" + label(status) + "」，不能改成「" + label(to) + "」");
        }
        status = to;
    }

    static String label(EnrollmentStatus s) {
        return switch (s) {
            case PENDING -> "待繳";
            case OVERDUE -> "逾期";
            case PAID -> "已繳";
            case REFUNDED -> "已退費";
        };
    }

    public Long getId() {
        return id;
    }

    public String getToken() {
        return token;
    }

    public int getTotal() {
        return total;
    }

    public EnrollmentStatus getStatus() {
        return status;
    }

    public Long getCourseId() {
        return courseId;
    }

    public String getChildName() {
        return childName;
    }

    public String getPlanName() {
        return planName;
    }

    public String getLineUserId() {
        return lineUserId;
    }

    public Instant getDueAt() {
        return dueAt;
    }
}
