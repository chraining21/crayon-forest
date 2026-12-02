package tw.crayonforest;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tw.crayonforest.enrollment.EnrollmentService;
import tw.crayonforest.payment.EcpayCheckMac;

@SpringBootTest(properties = {
        "app.admin.username=admin",
        "app.admin.password=test-password-123",
        "app.jwt.secret=test-secret-test-secret-test-secret-123",
        "app.line.channel-secret=line-test-secret",
        "app.enroll-limit-per-hour=10000",
})
@AutoConfigureMockMvc
class ApiIntegrationTest {

    static final String HASH_KEY = "pwFHCqoQZGmho4w6";
    static final String HASH_IV = "EkRm7iFT261dpevs";

    @Autowired MockMvc mvc;
    @Autowired JsonMapper json;
    @Autowired JdbcTemplate jdbc;
    @Autowired EnrollmentService enrollmentService;
    @Autowired tw.crayonforest.security.TestHooks hooks;

    String adminToken;

    @BeforeEach
    void login() throws Exception {
        hooks.resetLoginLimiter();
        adminToken = body(mvc.perform(post("/api/admin/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"admin\",\"password\":\"test-password-123\"}"))
                .andExpect(status().isOk())).path("token").asString();
    }

    // ---------- 公開 API ----------

    @Test
    void catalog_listsPublishedCoursesTeachersAndInfo() throws Exception {
        mvc.perform(get("/api/public/catalog"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.courses.length()").value(org.hamcrest.Matchers.greaterThanOrEqualTo(5)))
                .andExpect(jsonPath("$.courses[0].plans.length()").value(3))
                .andExpect(jsonPath("$.teachers.length()").value(org.hamcrest.Matchers.greaterThanOrEqualTo(2)))
                .andExpect(jsonPath("$.info.address").exists());
    }

    @Test
    void enroll_totalIsComputedOnServer() throws Exception {
        long course = newCourse("KIDS", 10, 3920, 400);
        JsonNode created = enroll(course, 9, true, true).andExpect(status().isCreated()).andReturn().getResponse()
                .getContentAsString().transform(json::readTree);

        assertThat(created.path("total").asInt()).isEqualTo(3920 - 392 + 400);
        assertThat(created.path("status").asString()).isEqualTo("PENDING");
        assertThat(created.path("token").asString()).hasSizeGreaterThan(20);
        assertThat(created.path("lineBindCode").asString()).matches("\\d{6}");
        assertThat(seats(course)).isEqualTo(1);
    }

    @Test
    void enroll_rejectsWrongAgeBadPhoneAndForeignAddOn() throws Exception {
        long course = newCourse("KIDS", 10, 1000, 100);
        enroll(course, 5, false, false).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("AGE_MISMATCH"));

        mvc.perform(post("/api/enrollments").contentType(MediaType.APPLICATION_JSON).content("""
                        {"childName":"小明","childAge":8,"parentName":"家長","phone":"12345",
                         "courseId":%d,"planId":%d,"addOnIds":[],"siblingDiscount":false}""".formatted(course, planOf(course))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.phone").exists());

        mvc.perform(post("/api/enrollments").contentType(MediaType.APPLICATION_JSON).content("""
                        {"childName":"小明","childAge":8,"parentName":"家長","phone":"0912345678",
                         "courseId":%d,"planId":%d,"addOnIds":[1],"siblingDiscount":false}""".formatted(course, planOf(course))))
                .andExpect(status().isBadRequest());
        assertThat(seats(course)).isZero();
    }

    @Test
    void enroll_failsWhenFull() throws Exception {
        long course = newCourse("KIDS", 1, 500, 0);
        enroll(course, 8, false, false).andExpect(status().isCreated());
        enroll(course, 8, false, false).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("COURSE_FULL"));
    }

    @Test
    void enroll_concurrentRequestsNeverOversell() throws Exception {
        long course = newCourse("KIDS", 5, 500, 0);
        ExecutorService pool = Executors.newFixedThreadPool(16);
        List<Callable<Integer>> jobs = new ArrayList<>();
        for (int i = 0; i < 40; i++) {
            jobs.add(() -> enroll(course, 8, false, false).andReturn().getResponse().getStatus());
        }
        List<Integer> codes = new ArrayList<>();
        for (Future<Integer> f : pool.invokeAll(jobs)) {
            codes.add(f.get());
        }
        pool.shutdown();
        assertThat(codes.stream().filter(c -> c == 201).count()).isEqualTo(5);
        assertThat(codes.stream().filter(c -> c == 409).count()).isEqualTo(35);
        assertThat(seats(course)).isEqualTo(5);
    }

    @Test
    void publicLookup_usesUnguessableToken() throws Exception {
        mvc.perform(get("/api/enrollments/1")).andExpect(status().isNotFound());
    }

    // ---------- 後台權限 ----------

    @Test
    void admin_requiresToken() throws Exception {
        mvc.perform(get("/api/admin/enrollments")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/admin/enrollments").header("Authorization", "Bearer not-a-jwt")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/admin/enrollments").header("Authorization", "Bearer " + forgedToken())).andExpect(status().isUnauthorized());
        mvc.perform(admin(get("/api/admin/enrollments"))).andExpect(status().isOk());
    }

    @Test
    void admin_loginRejectsWrongPasswordAndRateLimits() throws Exception {
        hooks.resetLoginLimiter();
        for (int i = 0; i < 5; i++) {
            mvc.perform(post("/api/admin/login").contentType(MediaType.APPLICATION_JSON)
                    .content("{\"username\":\"admin\",\"password\":\"wrong\"}")).andExpect(status().isUnauthorized());
        }
        mvc.perform(post("/api/admin/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"username\":\"admin\",\"password\":\"test-password-123\"}")).andExpect(status().isTooManyRequests());
    }

    @Test
    void cors_allowsOnlyTheFrontend() throws Exception {
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options("/api/admin/login")
                        .header("Origin", "http://localhost:3210")
                        .header("Access-Control-Request-Method", "POST"))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.header()
                        .string("Access-Control-Allow-Origin", "http://localhost:3210"));
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options("/api/admin/login")
                        .header("Origin", "https://evil.example")
                        .header("Access-Control-Request-Method", "POST"))
                .andExpect(status().isForbidden());
    }

    @Test
    void unknownRoutesAreDenied() throws Exception {
        mvc.perform(get("/actuator/env")).andExpect(status().is4xxClientError());
        mvc.perform(get("/h2-console")).andExpect(status().is4xxClientError());
    }

    // ---------- 後台 CRUD ----------

    @Test
    void admin_courseCrud_andGuards() throws Exception {
        long course = newCourse("TODDLER", 3, 800, 100);
        mvc.perform(admin(put("/api/admin/courses/" + course)).contentType(MediaType.APPLICATION_JSON)
                        .content(courseJson("TODDLER", 4, 900, 120, "新名字")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("新名字"))
                .andExpect(jsonPath("$.plans[0].price").value(900));

        enroll(course, 5, false, false).andExpect(status().isCreated());
        mvc.perform(admin(put("/api/admin/courses/" + course)).contentType(MediaType.APPLICATION_JSON)
                        .content(courseJson("TODDLER", 0, 900, 120, "x")))
                .andExpect(status().isBadRequest());
        mvc.perform(admin(delete("/api/admin/courses/" + course)))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("IN_USE"));

        long empty = newCourse("KIDS", 3, 800, 0);
        mvc.perform(admin(delete("/api/admin/courses/" + empty))).andExpect(status().isNoContent());
    }

    @Test
    void admin_infoRejectsNonHttpsLink() throws Exception {
        mvc.perform(admin(put("/api/admin/info")).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"address\":\"a\",\"phone\":\"p\",\"lineUrl\":\"javascript:alert(1)\",\"hours\":\"h\",\"announcement\":\"\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(admin(put("/api/admin/info")).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"address\":\"a\",\"phone\":\"p\",\"lineUrl\":\"https://lin.ee/abc\",\"hours\":\"h\",\"announcement\":\"颱風停課\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.announcement").value("颱風停課"));
    }

    @Test
    void admin_teacherInUseCannotBeDeleted() throws Exception {
        mvc.perform(admin(delete("/api/admin/teachers/1"))).andExpect(status().isConflict());
    }

    // ---------- 狀態機 ----------

    @Test
    void transitions_followStateMachine_andRefundReleasesSeat() throws Exception {
        long course = newCourse("KIDS", 5, 500, 0);
        long id = adminIdOf(enrollToken(course));

        transition(id, "REFUNDED").andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("ILLEGAL_TRANSITION"));
        transition(id, "PAID").andExpect(status().isOk()).andExpect(jsonPath("$.status").value("PAID"));
        transition(id, "PAID").andExpect(status().isConflict());
        transition(id, "REFUNDED").andExpect(status().isOk());
        transition(id, "PAID").andExpect(status().isConflict());
        assertThat(seats(course)).isZero();
    }

    @Test
    void overdueJob_marksExpiredPendingOnly() throws Exception {
        long course = newCourse("KIDS", 5, 500, 0);
        String expired = enrollToken(course);
        String fresh = enrollToken(course);
        jdbc.update("update enrollment set due_at = due_at - interval '10' day where token = ?", expired);

        enrollmentService.markOverdue();

        assertThat(statusOf(expired)).isEqualTo("OVERDUE");
        assertThat(statusOf(fresh)).isEqualTo("PENDING");
    }

    // ---------- 金流 ----------

    @Test
    void checkout_returnsSignedEcpayForm() throws Exception {
        String token = enrollToken(newCourse("KIDS", 5, 1200, 0));
        JsonNode co = body(mvc.perform(post("/api/enrollments/" + token + "/checkout")).andExpect(status().isOk()));
        Map<String, String> fields = toMap(co.path("fields"));

        assertThat(co.path("action").asString()).startsWith("https://payment-stage.ecpay.com.tw/");
        assertThat(fields.get("TotalAmount")).isEqualTo("1200");
        assertThat(fields.get("MerchantTradeNo")).matches("CF\\d{16}");
        assertThat(EcpayCheckMac.verify(fields, HASH_KEY, HASH_IV)).isTrue();
    }

    @Test
    void notify_marksPaidOnce_evenWhenResent() throws Exception {
        String token = enrollToken(newCourse("KIDS", 5, 1200, 0));
        String tradeNo = checkoutTradeNo(token);

        notify(tradeNo, "1200", "1").andExpect(content().string("1|OK"));
        notify(tradeNo, "1200", "1").andExpect(content().string("1|OK"));

        assertThat(statusOf(token)).isEqualTo("PAID");
        assertThat(jdbc.queryForObject(
                "select count(*) from notification n join enrollment e on e.id = n.enrollment_id where e.token = ? and n.kind = 'PAID'",
                Integer.class, token)).isEqualTo(1);
    }

    @Test
    void notify_concurrentDuplicates_stillSinglePayment() throws Exception {
        String token = enrollToken(newCourse("KIDS", 5, 1200, 0));
        String tradeNo = checkoutTradeNo(token);
        ExecutorService pool = Executors.newFixedThreadPool(10);
        List<Callable<Integer>> jobs = new ArrayList<>();
        for (int i = 0; i < 10; i++) {
            jobs.add(() -> notify(tradeNo, "1200", "1").andReturn().getResponse().getStatus());
        }
        pool.invokeAll(jobs);
        pool.shutdown();

        assertThat(statusOf(token)).isEqualTo("PAID");
        assertThat(jdbc.queryForObject(
                "select count(*) from notification n join enrollment e on e.id = n.enrollment_id where e.token = ? and n.kind = 'PAID'",
                Integer.class, token)).isEqualTo(1);
    }

    /** 2026-12-02 實際串綠界測試環境時發現：綠界送來的 Accept 不是 text/plain，被回 406，入帳失敗。 */
    @Test
    void notify_acceptsWhateverAcceptHeaderEcpaySends() throws Exception {
        String token = enrollToken(newCourse("KIDS", 5, 1200, 0));
        String tradeNo = checkoutTradeNo(token);

        mvc.perform(form(notifyParams(tradeNo, "1200", "1")).header("Accept", "application/json"))
                .andExpect(status().isOk())
                .andExpect(content().string("1|OK"));
        assertThat(statusOf(token)).isEqualTo("PAID");
    }

    @Test
    void notify_rejectsBadSignatureWrongAmountAndUnknownOrder() throws Exception {
        String token = enrollToken(newCourse("KIDS", 5, 1200, 0));
        String tradeNo = checkoutTradeNo(token);

        Map<String, String> forged = notifyParams(tradeNo, "1200", "1");
        forged.put("CheckMacValue", "0".repeat(64));
        mvc.perform(form(forged)).andExpect(content().string("0|CheckMacValue Error"));

        notify(tradeNo, "1", "1").andExpect(content().string("0|Amount Error"));
        notify("CF0000000000000000", "1200", "1").andExpect(content().string("0|Order Not Found"));
        notify(tradeNo, "1200", "10100058").andExpect(content().string("1|OK"));

        assertThat(statusOf(token)).isEqualTo("PENDING");
    }

    // ---------- LINE ----------

    @Test
    void lineWebhook_verifiesSignatureAndBinds() throws Exception {
        long course = newCourse("KIDS", 5, 500, 0);
        JsonNode created = body(enroll(course, 8, false, false));
        String code = created.path("lineBindCode").asString();
        String payload = """
                {"events":[{"type":"message","message":{"type":"text","text":"綁定 %s"},"source":{"userId":"U123"}}]}"""
                .formatted(code);

        mvc.perform(post("/api/line/webhook").contentType(MediaType.APPLICATION_JSON).content(payload)
                .header("X-Line-Signature", "bad")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/line/webhook").contentType(MediaType.APPLICATION_JSON).content(payload)
                .header("X-Line-Signature", lineSign(payload))).andExpect(status().isOk());

        assertThat(jdbc.queryForObject("select line_user_id from enrollment where line_bind_code = ?", String.class, code))
                .isEqualTo("U123");

        // 已綁定的報名不能被別的 LINE 帳號搶走
        String hijack = payload.replace("U123", "U999");
        mvc.perform(post("/api/line/webhook").contentType(MediaType.APPLICATION_JSON).content(hijack)
                .header("X-Line-Signature", lineSign(hijack))).andExpect(status().isOk());
        assertThat(jdbc.queryForObject("select line_user_id from enrollment where line_bind_code = ?", String.class, code))
                .isEqualTo("U123");
    }

    // ---------- helpers ----------

    MockHttpServletRequestBuilder admin(MockHttpServletRequestBuilder b) {
        return b.header("Authorization", "Bearer " + adminToken);
    }

    JsonNode body(org.springframework.test.web.servlet.ResultActions r) throws Exception {
        return json.readTree(r.andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8));
    }

    String courseJson(String age, int capacity, int price, int addOnPrice, String name) {
        String addOns = addOnPrice > 0 ? "[{\"name\":\"材料包\",\"price\":%d}]".formatted(addOnPrice) : "[]";
        return """
                {"name":"%s","summary":"測試","ageGroup":"%s","teacherId":1,"schedule":"每週六 10:00",
                 "capacity":%d,"art":"crayon","published":true,
                 "plans":[{"name":"一期 8 堂","lessons":8,"price":%d}],"addOns":%s}"""
                .formatted(name, age, capacity, price, addOns);
    }

    long newCourse(String age, int capacity, int price, int addOnPrice) throws Exception {
        return body(mvc.perform(admin(post("/api/admin/courses")).contentType(MediaType.APPLICATION_JSON)
                .content(courseJson(age, capacity, price, addOnPrice, "測試課"))).andExpect(status().isCreated()))
                .path("id").asLong();
    }

    long planOf(long course) {
        return jdbc.queryForObject("select min(id) from plan where course_id = ?", Long.class, course);
    }

    Long addOnOf(long course) {
        return jdbc.queryForObject("select min(id) from add_on where course_id = ?", Long.class, course);
    }

    int seats(long course) {
        return jdbc.queryForObject("select enrolled from course where id = ?", Integer.class, course);
    }

    org.springframework.test.web.servlet.ResultActions enroll(long course, int age, boolean sibling, boolean withAddOn)
            throws Exception {
        String addOns = withAddOn ? "[" + addOnOf(course) + "]" : "[]";
        return mvc.perform(post("/api/enrollments").contentType(MediaType.APPLICATION_JSON).content("""
                {"childName":"小明","childAge":%d,"parentName":"測試家長","phone":"0912-345-678",
                 "courseId":%d,"planId":%d,"addOnIds":%s,"siblingDiscount":%s}"""
                .formatted(age, course, planOf(course), addOns, sibling)));
    }

    String enrollToken(long course) throws Exception {
        return body(enroll(course, 8, false, false).andExpect(status().isCreated())).path("token").asString();
    }

    long adminIdOf(String token) {
        return jdbc.queryForObject("select id from enrollment where token = ?", Long.class, token);
    }

    String statusOf(String token) {
        return jdbc.queryForObject("select status from enrollment where token = ?", String.class, token);
    }

    org.springframework.test.web.servlet.ResultActions transition(long id, String to) throws Exception {
        return mvc.perform(admin(post("/api/admin/enrollments/" + id + "/transitions"))
                .contentType(MediaType.APPLICATION_JSON).content("{\"to\":\"" + to + "\"}"));
    }

    String checkoutTradeNo(String token) throws Exception {
        return body(mvc.perform(post("/api/enrollments/" + token + "/checkout"))).path("fields").path("MerchantTradeNo").asString();
    }

    Map<String, String> notifyParams(String tradeNo, String amount, String rtnCode) {
        Map<String, String> p = new LinkedHashMap<>();
        p.put("MerchantID", "3002607");
        p.put("MerchantTradeNo", tradeNo);
        p.put("RtnCode", rtnCode);
        p.put("RtnMsg", "交易成功");
        p.put("TradeNo", "2311261234567890");
        p.put("TradeAmt", amount);
        p.put("PaymentDate", "2026/11/26 18:00:00");
        p.put("PaymentType", "Credit_CreditCard");
        p.put("SimulatePaid", "0");
        p.put("CheckMacValue", EcpayCheckMac.compute(p, HASH_KEY, HASH_IV));
        return p;
    }

    org.springframework.test.web.servlet.ResultActions notify(String tradeNo, String amount, String rtnCode) throws Exception {
        return mvc.perform(form(notifyParams(tradeNo, amount, rtnCode)));
    }

    MockHttpServletRequestBuilder form(Map<String, String> params) {
        MockHttpServletRequestBuilder b = post("/api/payments/ecpay/notify").contentType(MediaType.APPLICATION_FORM_URLENCODED);
        params.forEach(b::param);
        return b;
    }

    Map<String, String> toMap(JsonNode node) {
        Map<String, String> m = new LinkedHashMap<>();
        node.properties().forEach(e -> m.put(e.getKey(), e.getValue().asString()));
        return m;
    }

    String lineSign(String body) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec("line-test-secret".getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        return Base64.getEncoder().encodeToString(mac.doFinal(body.getBytes(StandardCharsets.UTF_8)));
    }

    /** 用別把鑰匙簽的 token：格式正確，但簽章不對。 */
    String forgedToken() {
        String header = Base64.getUrlEncoder().withoutPadding().encodeToString("{\"alg\":\"HS256\"}".getBytes());
        String claims = Base64.getUrlEncoder().withoutPadding().encodeToString("{\"sub\":\"admin\",\"exp\":9999999999}".getBytes());
        return header + "." + claims + "." + Base64.getUrlEncoder().withoutPadding().encodeToString(new byte[32]);
    }
}
