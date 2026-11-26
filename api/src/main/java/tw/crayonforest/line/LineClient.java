package tw.crayonforest.line;

import java.util.List;
import java.util.Map;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import tw.crayonforest.AppProperties;

/** LINE Messaging API 推播。只用到 push message 一個端點。 */
@Component
public class LineClient {

    private final RestClient http;
    private final AppProperties.Line line;

    LineClient(RestClient.Builder builder, AppProperties props) {
        this.line = props.line();
        this.http = builder.baseUrl(line.apiBase()).build();
    }

    public boolean enabled() {
        return line.canPush();
    }

    public void push(String userId, String text, String retryKey) {
        http.post()
                .uri("/v2/bot/message/push")
                .contentType(MediaType.APPLICATION_JSON)
                .header("Authorization", "Bearer " + line.channelAccessToken())
                .header("X-Line-Retry-Key", retryKey)
                .body(Map.of("to", userId, "messages", List.of(Map.of("type", "text", "text", text))))
                .retrieve()
                .toBodilessEntity();
    }
}
