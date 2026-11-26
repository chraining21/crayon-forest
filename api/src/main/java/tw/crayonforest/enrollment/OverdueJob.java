package tw.crayonforest.enrollment;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
class OverdueJob {

    private static final Logger log = LoggerFactory.getLogger(OverdueJob.class);

    private final EnrollmentService service;

    OverdueJob(EnrollmentService service) {
        this.service = service;
    }

    @Scheduled(cron = "0 0 * * * *", zone = "Asia/Taipei")
    void run() {
        int n = service.markOverdue();
        if (n > 0) {
            log.info("Marked {} enrollments overdue", n);
        }
    }
}
