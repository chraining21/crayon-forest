package tw.crayonforest.payment;

import java.util.Map;
import org.springframework.http.MediaType;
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

    @PostMapping(value = "/api/payments/ecpay/notify",
            consumes = MediaType.APPLICATION_FORM_URLENCODED_VALUE,
            produces = MediaType.TEXT_PLAIN_VALUE)
    String notify(@RequestParam Map<String, String> params) {
        return service.handleNotify(params);
    }
}
