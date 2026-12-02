package tw.crayonforest.line;

import java.nio.charset.StandardCharsets;
import java.security.InvalidKeyException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Base64;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tw.crayonforest.AppProperties;
import tw.crayonforest.common.RateLimiter;
import tw.crayonforest.enrollment.EnrollmentService;

/**
 * 家長加教室官方帳號後，傳「綁定 123456」把 LINE 跟報名綁起來。
 * 每個請求都先驗 X-Line-Signature，確認真的是 LINE 送來的。
 */
@RestController
class LineWebhookController {

    private static final Logger log = LoggerFactory.getLogger(LineWebhookController.class);
    private static final Pattern BIND = Pattern.compile("綁定\\s*(\\d{6})");

    private final AppProperties.Line props;
    private final EnrollmentService enrollments;
    private final Notifier notifier;
    private final JsonMapper json;
    private final RateLimiter limiter;

    LineWebhookController(AppProperties props, EnrollmentService enrollments, Notifier notifier, JsonMapper json,
                          RateLimiter limiter) {
        this.limiter = limiter;
        this.props = props.line();
        this.enrollments = enrollments;
        this.notifier = notifier;
        this.json = json;
    }

    @PostMapping("/api/line/webhook")
    @Transactional
    ResponseEntity<Void> webhook(@RequestHeader(value = "X-Line-Signature", required = false) String signature,
                                 @RequestBody String body) {
        if (!validSignature(body, signature)) {
            // 只記「有沒有設定」，不記金鑰本身
            log.warn("LINE webhook rejected: bad signature (secret configured: {}, header present: {})",
                    props.channelSecret() != null && !props.channelSecret().isBlank(), signature != null);
            return ResponseEntity.status(401).build();
        }
        JsonNode root = json.readTree(body);
        for (JsonNode ev : root.path("events")) {
            if (!"message".equals(ev.path("type").asString())
                    || !"text".equals(ev.path("message").path("type").asString())) {
                continue;
            }
            String userId = ev.path("source").path("userId").asString();
            Matcher m = BIND.matcher(ev.path("message").path("text").asString());
            // 綁定碼只有 6 位數：每個 LINE 帳號每小時最多試 5 次，避免被亂猜
            if (!userId.isBlank() && m.find() && limiter.tryAcquire("bind:" + userId, 5, 3_600_000)) {
                boolean bound = enrollments.bindLine(m.group(1), userId).map(e -> {
                    notifier.send(e, "BOUND");
                    return true;
                }).isPresent();
                log.info("LINE bind attempt: {}", bound ? "bound" : "code not found or already bound");
            } else {
                log.info("LINE text message ignored (not a bind command)");
            }
        }
        return ResponseEntity.ok().build();
    }

    boolean validSignature(String body, String signature) {
        String secret = props.channelSecret();
        if (secret == null || secret.isBlank() || signature == null) {
            return false;
        }
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] expected = mac.doFinal(body.getBytes(StandardCharsets.UTF_8));
            return MessageDigest.isEqual(expected, Base64.getDecoder().decode(signature));
        } catch (NoSuchAlgorithmException | InvalidKeyException | IllegalArgumentException e) {
            return false;
        }
    }
}
