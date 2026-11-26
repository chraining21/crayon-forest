package tw.crayonforest.payment;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import java.time.Instant;

/** 每次按「前往付款」都是一筆，綠界的 MerchantTradeNo 不能重複使用。 */
@Entity
public class Payment {

    enum Status { CREATED, PAID, FAILED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    Long id;

    Long enrollmentId;
    String merchantTradeNo;
    int amount;

    @jakarta.persistence.Enumerated(jakarta.persistence.EnumType.STRING)
    Status status;

    String rtnCode;
    String tradeNo;
    Instant createdAt;
    Instant paidAt;
}
