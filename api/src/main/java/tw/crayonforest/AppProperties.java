package tw.crayonforest;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app")
public record AppProperties(
        String frontendUrl,
        String publicUrl,
        int paymentDueDays,
        Admin admin,
        Jwt jwt,
        Ecpay ecpay,
        Line line) {

    public record Admin(String username, String password) {}

    public record Jwt(String secret) {}

    public record Ecpay(String merchantId, String hashKey, String hashIv, String actionUrl) {}

    public record Line(String channelAccessToken, String channelSecret, String apiBase) {
        public boolean canPush() {
            return channelAccessToken != null && !channelAccessToken.isBlank();
        }
    }
}
