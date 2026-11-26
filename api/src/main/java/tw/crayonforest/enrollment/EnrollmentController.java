package tw.crayonforest.enrollment;

import static tw.crayonforest.enrollment.EnrollmentDtos.*;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import tw.crayonforest.common.ApiException;
import tw.crayonforest.common.RateLimiter;

@RestController
class EnrollmentController {

    private final EnrollmentService service;
    private final RateLimiter limiter;
    private final int perHour;

    EnrollmentController(EnrollmentService service, RateLimiter limiter,
                         @Value("${app.enroll-limit-per-hour:20}") int perHour) {
        this.service = service;
        this.limiter = limiter;
        this.perHour = perHour;
    }

    @PostMapping("/api/enrollments")
    @ResponseStatus(HttpStatus.CREATED)
    PublicEnrollment create(@Valid @RequestBody CreateEnrollment in, HttpServletRequest req) {
        // 防止有人大量建立假報名把名額佔光：同一個 IP 每小時有上限（預設 20 筆）
        if (!limiter.tryAcquire("enroll:" + req.getRemoteAddr(), perHour, 3_600_000)) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "TOO_MANY_REQUESTS", "報名次數太多了，請稍後再試或直接聯絡教室");
        }
        return PublicEnrollment.of(service.create(in));
    }

    @GetMapping("/api/enrollments/{token}")
    PublicEnrollment get(@PathVariable String token) {
        return PublicEnrollment.of(service.byToken(token));
    }

    // ---------- 後台 ----------

    @GetMapping("/api/admin/enrollments")
    List<AdminEnrollment> list(@RequestParam(required = false) EnrollmentStatus status) {
        return service.list(status).stream().map(AdminEnrollment::of).toList();
    }

    @PostMapping("/api/admin/enrollments/{id}/transitions")
    AdminEnrollment transition(@PathVariable Long id, @Valid @RequestBody TransitionRequest in) {
        return AdminEnrollment.of(service.transition(id, in.to()));
    }
}
