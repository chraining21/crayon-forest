package tw.crayonforest;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import tw.crayonforest.enrollment.EnrollmentStatus;
import tw.crayonforest.enrollment.Pricing;
import tw.crayonforest.payment.EcpayCheckMac;

class UnitTests {

    @Test
    void pricing_appliesSiblingDiscountToTuitionOnly() {
        var q = Pricing.quote(3920, List.of(400), true);
        assertThat(q.discount()).isEqualTo(392);
        assertThat(q.total()).isEqualTo(3920 - 392 + 400);
    }

    @Test
    void pricing_withoutExtras_isPlanPrice() {
        assertThat(Pricing.quote(560, List.of(), false).total()).isEqualTo(560);
    }

    @Test
    void stateMachine_onlyAllowsDocumentedTransitions() {
        assertThat(EnrollmentStatus.PENDING.canMoveTo(EnrollmentStatus.PAID)).isTrue();
        assertThat(EnrollmentStatus.PENDING.canMoveTo(EnrollmentStatus.OVERDUE)).isTrue();
        assertThat(EnrollmentStatus.OVERDUE.canMoveTo(EnrollmentStatus.PAID)).isTrue();
        assertThat(EnrollmentStatus.PAID.canMoveTo(EnrollmentStatus.REFUNDED)).isTrue();

        assertThat(EnrollmentStatus.PENDING.canMoveTo(EnrollmentStatus.REFUNDED)).isFalse();
        assertThat(EnrollmentStatus.PAID.canMoveTo(EnrollmentStatus.PAID)).isFalse();
        assertThat(EnrollmentStatus.REFUNDED.canMoveTo(EnrollmentStatus.PAID)).isFalse();
        assertThat(EnrollmentStatus.OVERDUE.canMoveTo(EnrollmentStatus.PENDING)).isFalse();
    }

    /** 綠界技術文件「檢查碼機制」的範例參數與結果。 */
    @Test
    void checkMac_matchesEcpayDocumentExample() {
        Map<String, String> p = new LinkedHashMap<>();
        p.put("TradeDesc", "促銷方案");
        p.put("PaymentType", "aio");
        p.put("MerchantTradeDate", "2023/03/12 15:30:23");
        p.put("MerchantTradeNo", "ecpay20230312153023");
        p.put("MerchantID", "3002607");
        p.put("ReturnURL", "https://www.ecpay.com.tw/receive.php");
        p.put("ItemName", "Apple iphone 15");
        p.put("TotalAmount", "30000");
        p.put("ChoosePayment", "ALL");
        p.put("EncryptType", "1");

        assertThat(EcpayCheckMac.compute(p, "pwFHCqoQZGmho4w6", "EkRm7iFT261dpevs"))
                .isEqualTo("6C51C9E6888DE861FD62FB1DD17029FC742634498FD813DC43D4243B5685B840");
    }

    @Test
    void checkMac_verifyRejectsTampering() {
        Map<String, String> p = new LinkedHashMap<>(Map.of("MerchantID", "3002607", "TradeAmt", "100"));
        p.put("CheckMacValue", EcpayCheckMac.compute(p, "k", "v"));
        assertThat(EcpayCheckMac.verify(p, "k", "v")).isTrue();

        p.put("TradeAmt", "1");
        assertThat(EcpayCheckMac.verify(p, "k", "v")).isFalse();
    }
}
