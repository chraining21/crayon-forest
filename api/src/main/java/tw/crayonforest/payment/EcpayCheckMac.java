package tw.crayonforest.payment;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;

/**
 * 綠界 CheckMacValue（SHA256）：
 * 參數依名稱排序 → 前後加 HashKey / HashIV → 照 .NET UrlEncode 規則編碼 → 轉小寫 → SHA256 → 轉大寫。
 */
public final class EcpayCheckMac {

    private EcpayCheckMac() {}

    public static String compute(Map<String, String> params, String hashKey, String hashIv) {
        Map<String, String> sorted = new TreeMap<>(String.CASE_INSENSITIVE_ORDER);
        params.forEach((k, v) -> {
            if (!"CheckMacValue".equalsIgnoreCase(k)) {
                sorted.put(k, v == null ? "" : v);
            }
        });
        String joined = sorted.entrySet().stream()
                .map(e -> e.getKey() + "=" + e.getValue())
                .collect(Collectors.joining("&"));
        String raw = "HashKey=" + hashKey + "&" + joined + "&HashIV=" + hashIv;
        String encoded = dotNetUrlEncode(raw).toLowerCase();
        return sha256(encoded).toUpperCase();
    }

    /** 比對時用固定時間比較，避免被用時間差猜出正確值。 */
    public static boolean verify(Map<String, String> params, String hashKey, String hashIv) {
        String given = params.get("CheckMacValue");
        if (given == null) {
            return false;
        }
        String expected = compute(params, hashKey, hashIv);
        return MessageDigest.isEqual(expected.getBytes(StandardCharsets.US_ASCII),
                given.toUpperCase().getBytes(StandardCharsets.US_ASCII));
    }

    /** Java 的 URLEncoder 會多編碼 ! ( )，.NET 不會，綠界照 .NET 的規則算。 */
    static String dotNetUrlEncode(String s) {
        return URLEncoder.encode(s, StandardCharsets.UTF_8)
                .replace("%21", "!")
                .replace("%28", "(")
                .replace("%29", ")");
    }

    private static String sha256(String s) {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256").digest(s.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
