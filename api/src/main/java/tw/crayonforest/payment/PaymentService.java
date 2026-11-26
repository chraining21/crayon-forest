package tw.crayonforest.payment;

import java.security.SecureRandom;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tw.crayonforest.AppProperties;
import tw.crayonforest.catalog.CourseRepository;
import tw.crayonforest.common.ApiException;
import tw.crayonforest.enrollment.Enrollment;
import tw.crayonforest.enrollment.EnrollmentService;

@Service
public class PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);
    private static final ZoneId TAIPEI = ZoneId.of("Asia/Taipei");
    private static final DateTimeFormatter TRADE_DATE = DateTimeFormatter.ofPattern("yyyy/MM/dd HH:mm:ss").withZone(TAIPEI);
    private static final DateTimeFormatter TRADE_NO = DateTimeFormatter.ofPattern("yyMMddHHmmss").withZone(TAIPEI);
    private static final SecureRandom RANDOM = new SecureRandom();

    public record Checkout(String action, Map<String, String> fields) {}

    private final PaymentRepository payments;
    private final EnrollmentService enrollments;
    private final CourseRepository courses;
    private final AppProperties props;
    private final Clock clock;

    PaymentService(PaymentRepository payments, EnrollmentService enrollments, CourseRepository courses,
                   AppProperties props, Clock clock) {
        this.payments = payments;
        this.enrollments = enrollments;
        this.courses = courses;
        this.props = props;
        this.clock = clock;
    }

    @Transactional
    public Checkout checkout(String token) {
        Enrollment e = enrollments.byToken(token);
        if (!e.getStatus().awaitingPayment()) {
            throw ApiException.conflict("ILLEGAL_TRANSITION", "這筆報名不需要再付款");
        }
        String courseName = courses.findById(e.getCourseId()).map(c -> c.getName()).orElse("美術課");
        Instant now = clock.instant();

        Payment p = new Payment();
        p.enrollmentId = e.getId();
        p.merchantTradeNo = "CF" + TRADE_NO.format(now) + "%04d".formatted(RANDOM.nextInt(10_000));
        p.amount = e.getTotal();
        p.status = Payment.Status.CREATED;
        p.createdAt = now;
        payments.save(p);

        var ecpay = props.ecpay();
        Map<String, String> f = new LinkedHashMap<>();
        f.put("MerchantID", ecpay.merchantId());
        f.put("MerchantTradeNo", p.merchantTradeNo);
        f.put("MerchantTradeDate", TRADE_DATE.format(now));
        f.put("PaymentType", "aio");
        f.put("TotalAmount", Integer.toString(p.amount));
        f.put("TradeDesc", "兒童美術課報名");
        // 綠界用 # 分隔多個品項，名稱裡的 # 先拿掉
        f.put("ItemName", (courseName + " " + e.getPlanName()).replace("#", " "));
        f.put("ReturnURL", props.publicUrl() + "/api/payments/ecpay/notify");
        f.put("ClientBackURL", props.frontendUrl() + "/enroll/result?token=" + e.getToken());
        f.put("ChoosePayment", "ALL");
        f.put("EncryptType", "1");
        f.put("CheckMacValue", EcpayCheckMac.compute(f, ecpay.hashKey(), ecpay.hashIv()));
        return new Checkout(ecpay.actionUrl(), f);
    }

    /**
     * 綠界背景通知。回傳要原樣回給綠界的字串。
     * 檢查順序：簽章 → 訂單存在 → 金額相符 → 付款結果，任何一關不過都不入帳。
     */
    @Transactional
    public String handleNotify(Map<String, String> params) {
        var ecpay = props.ecpay();
        if (!EcpayCheckMac.verify(params, ecpay.hashKey(), ecpay.hashIv())) {
            log.warn("ECPay notify with bad CheckMacValue, MerchantTradeNo={}", params.get("MerchantTradeNo"));
            return "0|CheckMacValue Error";
        }
        if (!ecpay.merchantId().equals(params.get("MerchantID"))) {
            return "0|MerchantID Error";
        }
        Payment p = payments.findByMerchantTradeNo(params.getOrDefault("MerchantTradeNo", "")).orElse(null);
        if (p == null) {
            log.warn("ECPay notify for unknown MerchantTradeNo={}", params.get("MerchantTradeNo"));
            return "0|Order Not Found";
        }
        if (!Integer.toString(p.amount).equals(params.get("TradeAmt"))) {
            log.error("ECPay amount mismatch for {}: expected {}, got {}", p.merchantTradeNo, p.amount, params.get("TradeAmt"));
            return "0|Amount Error";
        }
        if (p.status == Payment.Status.PAID) {
            return "1|OK"; // 重送的通知：已處理過，直接回 OK
        }
        p.rtnCode = params.get("RtnCode");
        p.tradeNo = params.get("TradeNo");
        if ("1".equals(p.rtnCode)) {
            p.status = Payment.Status.PAID;
            p.paidAt = clock.instant();
            if ("1".equals(params.get("SimulatePaid"))) {
                log.info("ECPay simulated payment for {}", p.merchantTradeNo);
            }
            enrollments.markPaid(p.enrollmentId);
        } else {
            p.status = Payment.Status.FAILED;
        }
        return "1|OK";
    }
}
