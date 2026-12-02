package tw.crayonforest.payment;

import java.util.Map;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
class PaymentController {

    private final PaymentService service;

    PaymentController(PaymentService service) {
        this.service = service;
    }

    @PostMapping("/api/enrollments/{token}/checkout")
    PaymentService.Checkout checkout(@PathVariable String token) {
        return service.checkout(token);
    }

    // 不限定 produces：綠界送來的 Accept 不一定是 text/plain，限定的話會被回 406、入帳失敗
    @PostMapping(value = "/api/payments/ecpay/notify", consumes = MediaType.APPLICATION_FORM_URLENCODED_VALUE)
    ResponseEntity<String> notify(@RequestParam Map<String, String> params) {
        return ResponseEntity.ok().contentType(MediaType.TEXT_PLAIN).body(service.handleNotify(params));
    }
}
