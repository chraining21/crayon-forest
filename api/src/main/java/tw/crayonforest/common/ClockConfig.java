package tw.crayonforest.common;

import java.time.Clock;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
class ClockConfig {

    /** 抽出時鐘，測試才能模擬「三天後」。 */
    @Bean
    Clock clock() {
        return Clock.systemUTC();
    }
}
