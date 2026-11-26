package tw.crayonforest.enrollment;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;

public final class EnrollmentDtos {

    private EnrollmentDtos() {}

    public record CreateEnrollment(
            @NotBlank(message = "請填孩子的名字或暱稱") @Size(max = 20) String childName,
            @Min(value = 4, message = "年紀要在 4～12 歲之間") @Max(value = 12, message = "年紀要在 4～12 歲之間") int childAge,
            @NotBlank(message = "請填家長姓名") @Size(max = 30) String parentName,
            @NotNull @Pattern(regexp = "^09\\d{2}-?\\d{3}-?\\d{3}$", message = "請填 09 開頭的 10 碼手機號碼") String phone,
            @NotNull(message = "請選課程") Long courseId,
            @NotNull(message = "請選方案") Long planId,
            @Size(max = 10) List<@NotNull Long> addOnIds,
            boolean siblingDiscount) {}

    /** 給家長看的：不含電話等個資以外的東西，用 token 查。 */
    public record PublicEnrollment(String token, String status, int total, Instant dueAt, String lineBindCode,
                                   boolean lineBound) {
        static PublicEnrollment of(Enrollment e) {
            return new PublicEnrollment(e.token, e.status.name(), e.total, e.dueAt, e.lineBindCode,
                    e.lineUserId != null);
        }
    }

    public record AdminEnrollment(
            Long id, Instant createdAt, String childName, int childAge, String parentName, String phone,
            Long courseId, Long planId, String planName, List<Long> addOnIds, boolean siblingDiscount,
            int total, String status, Instant dueAt, boolean lineBound, List<String> nextStatuses) {
        static AdminEnrollment of(Enrollment e) {
            return new AdminEnrollment(e.id, e.createdAt, e.childName, e.childAge, e.parentName, e.phone,
                    e.courseId, e.planId, e.planName, e.addOns.stream().map(Enrollment.AddOnSnapshot::addOnId).toList(),
                    e.siblingDiscount, e.total, e.status.name(), e.dueAt, e.lineUserId != null,
                    e.status.next().stream().map(Enum::name).sorted().toList());
        }
    }

    public record TransitionRequest(@NotNull(message = "請指定要改成的狀態") EnrollmentStatus to) {}
}
