package tw.crayonforest.security;

import org.springframework.stereotype.Component;
import tw.crayonforest.common.RateLimiter;

/** 測試用：讓測試可以清掉登入限速的計數。 */
@Component
public class TestHooks {

    private final RateLimiter limiter;

    TestHooks(RateLimiter limiter) {
        this.limiter = limiter;
    }

    public void resetLoginLimiter() {
        limiter.reset();
    }
}
