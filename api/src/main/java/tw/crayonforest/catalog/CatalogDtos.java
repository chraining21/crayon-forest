package tw.crayonforest.catalog;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;

/** API 進出的資料形狀（與前台 web/src/lib/types.ts 對應）。 */
public final class CatalogDtos {

    private CatalogDtos() {}

    public record PlanDto(Long id, String name, int lessons, int price) {
        static PlanDto of(Plan p) {
            return new PlanDto(p.id, p.name, p.lessons, p.price);
        }
    }

    public record AddOnDto(Long id, String name, int price) {
        static AddOnDto of(AddOn a) {
            return new AddOnDto(a.id, a.name, a.price);
        }
    }

    public record CourseDto(
            Long id, String name, String summary, Course.AgeGroup ageGroup, Long teacherId, String schedule,
            int capacity, int enrolled, int seatsLeft, String art, boolean published,
            List<PlanDto> plans, List<AddOnDto> addOns) {
        static CourseDto of(Course c) {
            return new CourseDto(c.id, c.name, c.summary, c.ageGroup, c.teacherId, c.schedule,
                    c.capacity, c.enrolled, Math.max(0, c.capacity - c.enrolled), c.art, c.published,
                    c.plans.stream().map(PlanDto::of).toList(),
                    c.addOns.stream().map(AddOnDto::of).toList());
        }
    }

    public record TeacherDto(Long id, String name, String title, String bio) {
        static TeacherDto of(Teacher t) {
            return new TeacherDto(t.id, t.name, t.title, t.bio);
        }
    }

    public record InfoDto(String address, String phone, String lineUrl, String hours, String announcement) {
        static InfoDto of(ClassroomInfo i) {
            return new InfoDto(i.address, i.phone, i.lineUrl, i.hours, i.announcement);
        }
    }

    public record CatalogDto(List<CourseDto> courses, List<TeacherDto> teachers, InfoDto info) {}

    // ---------- 後台輸入 ----------

    public record PlanInput(
            Long id,
            @NotBlank(message = "請填方案名稱") @Size(max = 20) String name,
            @Min(value = 1, message = "堂數至少 1") @Max(200) int lessons,
            @Min(value = 0, message = "金額不能是負的") @Max(1_000_000) int price) {}

    public record AddOnInput(
            Long id,
            @NotBlank(message = "請填加購名稱") @Size(max = 20) String name,
            @Min(value = 0, message = "金額不能是負的") @Max(1_000_000) int price) {}

    public record CourseInput(
            @NotBlank(message = "請填課程名稱") @Size(max = 30) String name,
            @Size(max = 80) String summary,
            @NotNull(message = "請選年齡組") Course.AgeGroup ageGroup,
            @NotNull(message = "請選老師") Long teacherId,
            @NotBlank(message = "請填上課時間") @Size(max = 40) String schedule,
            @Min(value = 1, message = "名額至少 1") @Max(200) int capacity,
            @NotBlank @Pattern(regexp = "crayon|clay|watercolor|sketch|collage") String art,
            boolean published,
            @NotEmpty(message = "至少要有一個方案") @Size(max = 10) List<@Valid PlanInput> plans,
            @Size(max = 10) List<@Valid AddOnInput> addOns) {}

    public record TeacherInput(
            @NotBlank(message = "請填老師的稱呼") @Size(max = 20) String name,
            @Size(max = 30) String title,
            @Size(max = 200) String bio) {}

    public record InfoInput(
            @Size(max = 80) String address,
            @Size(max = 20) String phone,
            @Size(max = 200) @Pattern(regexp = "^$|^https://\\S+$", message = "連結要以 https:// 開頭") String lineUrl,
            @Size(max = 80) String hours,
            @Size(max = 100) String announcement) {}
}
