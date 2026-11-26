package tw.crayonforest.enrollment;

import java.util.Set;

/**
 * 繳費狀態機。只允許下面這些轉換，其他一律拒絕：
 * PENDING → PAID / OVERDUE，OVERDUE → PAID，PAID → REFUNDED。
 * 所以「已退費」不會再變回「已繳」，同一筆也不會被收兩次錢。
 */
public enum EnrollmentStatus {
    PENDING,
    OVERDUE,
    PAID,
    REFUNDED;

    public Set<EnrollmentStatus> next() {
        return switch (this) {
            case PENDING -> Set.of(PAID, OVERDUE);
            case OVERDUE -> Set.of(PAID);
            case PAID -> Set.of(REFUNDED);
            case REFUNDED -> Set.of();
        };
    }

    public boolean canMoveTo(EnrollmentStatus to) {
        return next().contains(to);
    }

    public boolean awaitingPayment() {
        return this == PENDING || this == OVERDUE;
    }
}
