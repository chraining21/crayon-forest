package tw.crayonforest.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import tw.crayonforest.AppProperties;
import tw.crayonforest.common.ApiException;
import tw.crayonforest.common.RateLimiter;

@RestController
class AuthController {

    private static final Logger log = LoggerFactory.getLogger(AuthController.class);
    private static final Duration TTL = Duration.ofHours(8);

    record LoginRequest(@NotBlank @Size(max = 64) String username, @NotBlank @Size(max = 128) String password) {}

    record LoginResponse(String token, Instant expiresAt) {}

    private final JwtEncoder encoder;
    private final RateLimiter limiter;
    private final Clock clock;
    private final String username;
    private final String password;

    AuthController(JwtEncoder encoder, RateLimiter limiter, Clock clock, AppProperties props) {
        this.encoder = encoder;
        this.limiter = limiter;
        this.clock = clock;
        this.username = props.admin().username();
        String pw = props.admin().password();
        if (pw == null || pw.isBlank()) {
            byte[] b = new byte[9];
            new SecureRandom().nextBytes(b);
            pw = Base64.getUrlEncoder().withoutPadding().encodeToString(b);
            log.warn("ADMIN_PASSWORD 沒設定，這次啟動的示範後台密碼：{}", pw);
        }
        this.password = pw;
    }

    @PostMapping("/api/admin/login")
    LoginResponse login(@Valid @RequestBody LoginRequest in, HttpServletRequest req) {
        String ip = req.getRemoteAddr();
        // 同一個 IP 每分鐘最多試 5 次
        if (!limiter.tryAcquire("login:" + ip, 5, 60_000)) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "TOO_MANY_REQUESTS", "嘗試太多次了，請一分鐘後再試");
        }
        // 帳號、密碼都用固定時間比較，而且兩個都比完才判斷，避免用回應時間猜帳號
        boolean userOk = constantEquals(username, in.username());
        boolean passOk = constantEquals(password, in.password());
        if (!(userOk & passOk)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "帳號或密碼不對");
        }
        Instant now = clock.instant();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer("crayon-forest")
                .subject(username)
                .issuedAt(now)
                .expiresAt(now.plus(TTL))
                .claim("scope", "admin")
                .build();
        String token = encoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims))
                .getTokenValue();
        return new LoginResponse(token, now.plus(TTL));
    }

    private static boolean constantEquals(String a, String b) {
        return MessageDigest.isEqual(a.getBytes(StandardCharsets.UTF_8), b.getBytes(StandardCharsets.UTF_8));
    }
}
