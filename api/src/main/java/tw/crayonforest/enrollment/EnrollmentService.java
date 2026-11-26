package tw.crayonforest.enrollment;

import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tw.crayonforest.AppProperties;
import tw.crayonforest.catalog.AddOn;
import tw.crayonforest.catalog.Course;
import tw.crayonforest.catalog.CourseRepository;
import tw.crayonforest.catalog.Plan;
import tw.crayonforest.common.ApiException;
import tw.crayonforest.enrollment.EnrollmentDtos.CreateEnrollment;

@Service
public class EnrollmentService {

    private static final Logger log = LoggerFactory.getLogger(EnrollmentService.class);
    private static final SecureRandom RANDOM = new SecureRandom();

    private final EnrollmentRepository enrollments;
    private final CourseRepository courses;
    private final ApplicationEventPublisher events;
    private final Clock clock;
    private final Duration dueIn;

    EnrollmentService(EnrollmentRepository enrollments, CourseRepository courses,
                      ApplicationEventPublisher events, Clock clock, AppProperties props) {
        this.enrollments = enrollments;
        this.courses = courses;
        this.events = events;
        this.clock = clock;
        this.dueIn = Duration.ofDays(props.paymentDueDays());
    }

    @Transactional
    public Enrollment create(CreateEnrollment in) {
        Course course = courses.findById(in.courseId())
                .filter(Course::isPublished)
                .orElseThrow(() -> ApiException.notFound("這堂課"));
        if (!course.getAgeGroup().accepts(in.childAge())) {
            throw ApiException.conflict("AGE_MISMATCH", "孩子的年紀不適合這堂課");
        }
        Plan plan = course.plan(in.planId())
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "這堂課沒有這個方案"));

        var wanted = new HashSet<>(in.addOnIds() == null ? List.<Long>of() : in.addOnIds());
        List<AddOn> addOns = course.getAddOns().stream().filter(a -> wanted.contains(a.getId())).toList();
        if (addOns.size() != wanted.size()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "這堂課沒有這個加購項目");
        }

        // 先搶名額：條件式更新，額滿就直接失敗，不會超賣
        if (courses.reserveSeat(course.getId()) == 0) {
            throw ApiException.conflict("COURSE_FULL", "這期額滿了");
        }

        var quote = Pricing.quote(plan.getPrice(), addOns.stream().map(AddOn::getPrice).toList(), in.siblingDiscount());
        Instant now = clock.instant();

        Enrollment e = new Enrollment();
        e.token = randomToken();
        e.childName = in.childName().strip();
        e.childAge = in.childAge();
        e.parentName = in.parentName().strip();
        e.phone = in.phone().replace("-", "");
        e.courseId = course.getId();
        e.planId = plan.getId();
        e.planName = plan.getName();
        e.siblingDiscount = in.siblingDiscount();
        e.total = quote.total();
        e.status = EnrollmentStatus.PENDING;
        e.createdAt = now;
        e.dueAt = now.plus(dueIn);
        e.lineBindCode = uniqueBindCode();
        addOns.forEach(a -> e.addOns.add(new Enrollment.AddOnSnapshot(a.getId(), a.getName(), a.getPrice())));
        return enrollments.save(e);
    }

    @Transactional(readOnly = true)
    public Enrollment byToken(String token) {
        return enrollments.findByToken(token).orElseThrow(() -> ApiException.notFound("這筆報名"));
    }

    @Transactional(readOnly = true)
    public List<Enrollment> list(EnrollmentStatus status) {
        return status == null ? enrollments.findAllByOrderByIdDesc() : enrollments.findByStatusOrderByIdDesc(status);
    }

    /** 後台手動改狀態（收現金、退費…）。 */
    @Transactional
    public Enrollment transition(Long id, EnrollmentStatus to) {
        Enrollment e = enrollments.findById(id).orElseThrow(() -> ApiException.notFound("這筆報名"));
        return change(e, to);
    }

    /**
     * 金流通知入帳。冪等：已經是「已繳」就回 false、什麼都不做，
     * 綠界重送同一則通知也不會重複入帳或重複發 LINE。
     */
    @Transactional
    public boolean markPaid(Long id) {
        Enrollment e = enrollments.findById(id).orElseThrow(() -> ApiException.notFound("這筆報名"));
        if (e.status == EnrollmentStatus.PAID) {
            return false;
        }
        if (!e.status.awaitingPayment()) {
            // 例如已退費的單又收到付款通知：不自動入帳，留給人工處理
            log.warn("Payment received for enrollment {} in status {}, needs manual review", id, e.status);
            return false;
        }
        change(e, EnrollmentStatus.PAID);
        return true;
    }

    /** 每小時把過了繳費期限的「待繳」改成「逾期」。 */
    @Transactional
    public int markOverdue() {
        List<Enrollment> due = enrollments.findByStatusAndDueAtBefore(EnrollmentStatus.PENDING, clock.instant());
        due.forEach(e -> change(e, EnrollmentStatus.OVERDUE));
        return due.size();
    }

    @Transactional
    public Optional<Enrollment> bindLine(String code, String lineUserId) {
        // 已經綁過的就不能再被別人綁走（先綁先贏）
        return enrollments.findByLineBindCode(code).filter(e -> e.lineUserId == null).map(e -> {
            e.lineUserId = lineUserId;
            return e;
        });
    }

    private Enrollment change(Enrollment e, EnrollmentStatus to) {
        EnrollmentStatus from = e.status;
        e.moveTo(to);
        if (to == EnrollmentStatus.REFUNDED) {
            courses.releaseSeat(e.courseId);
        }
        Enrollment saved = enrollments.saveAndFlush(e);
        events.publishEvent(new StatusChanged(e.id, from, to));
        return saved;
    }

    private static String randomToken() {
        byte[] b = new byte[18];
        RANDOM.nextBytes(b);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(b);
    }

    private String uniqueBindCode() {
        for (int i = 0; i < 20; i++) {
            String code = "%06d".formatted(RANDOM.nextInt(1_000_000));
            if (!enrollments.existsByLineBindCode(code)) {
                return code;
            }
        }
        throw new IllegalStateException("Could not allocate LINE bind code");
    }
}
