package tw.crayonforest.catalog;

import static tw.crayonforest.catalog.CatalogDtos.*;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tw.crayonforest.common.ApiException;

@Service
public class CatalogService {

    private final CourseRepository courses;
    private final TeacherRepository teachers;
    private final ClassroomInfoRepository info;

    CatalogService(CourseRepository courses, TeacherRepository teachers, ClassroomInfoRepository info) {
        this.courses = courses;
        this.teachers = teachers;
        this.info = info;
    }

    @Transactional(readOnly = true)
    public CatalogDto publicCatalog() {
        return new CatalogDto(
                courses.findByPublishedTrueOrderById().stream().map(CourseDto::of).toList(),
                teachers.findAllByOrderById().stream().map(TeacherDto::of).toList(),
                InfoDto.of(loadInfo()));
    }

    // ---------- 課程 ----------

    @Transactional(readOnly = true)
    public List<CourseDto> allCourses() {
        return courses.findAllByOrderById().stream().map(CourseDto::of).toList();
    }

    @Transactional
    public CourseDto createCourse(CourseInput in) {
        Course c = new Course();
        apply(c, in);
        return CourseDto.of(courses.save(c));
    }

    @Transactional
    public CourseDto updateCourse(Long id, CourseInput in) {
        Course c = courses.findById(id).orElseThrow(() -> ApiException.notFound("這堂課"));
        if (in.capacity() < c.enrolled) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED",
                    "已經有 " + c.enrolled + " 位報名，名額不能少於這個數字");
        }
        apply(c, in);
        return CourseDto.of(courses.saveAndFlush(c));
    }

    @Transactional
    public void deleteCourse(Long id) {
        Course c = courses.findById(id).orElseThrow(() -> ApiException.notFound("這堂課"));
        if (c.enrolled > 0) {
            throw ApiException.conflict("IN_USE", "這堂課已經有人報名，不能刪除，可以改成不公開");
        }
        courses.delete(c);
    }

    private void apply(Course c, CourseInput in) {
        if (!teachers.existsById(in.teacherId())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "找不到這位老師");
        }
        c.name = in.name().strip();
        c.summary = Objects.requireNonNullElse(in.summary(), "").strip();
        c.ageGroup = in.ageGroup();
        c.teacherId = in.teacherId();
        c.schedule = in.schedule().strip();
        c.capacity = in.capacity();
        c.art = in.art();
        c.published = in.published();
        syncPlans(c, in.plans());
        syncAddOns(c, in.addOns() == null ? List.of() : in.addOns());
    }

    /** 保留沿用的方案 id，刪掉沒送來的，新增沒有 id 的。 */
    private static void syncPlans(Course c, List<PlanInput> inputs) {
        Map<Long, Plan> existing = c.plans.stream().collect(Collectors.toMap(p -> p.id, Function.identity()));
        List<Plan> next = new ArrayList<>();
        for (int i = 0; i < inputs.size(); i++) {
            PlanInput in = inputs.get(i);
            Plan p = in.id() != null && existing.containsKey(in.id()) ? existing.get(in.id()) : new Plan();
            p.name = in.name().strip();
            p.lessons = in.lessons();
            p.price = in.price();
            p.sortOrder = i;
            next.add(p);
        }
        c.plans.clear();
        c.plans.addAll(next);
    }

    private static void syncAddOns(Course c, List<AddOnInput> inputs) {
        Map<Long, AddOn> existing = c.addOns.stream().collect(Collectors.toMap(a -> a.id, Function.identity()));
        List<AddOn> next = new ArrayList<>();
        for (int i = 0; i < inputs.size(); i++) {
            AddOnInput in = inputs.get(i);
            AddOn a = in.id() != null && existing.containsKey(in.id()) ? existing.get(in.id()) : new AddOn();
            a.name = in.name().strip();
            a.price = in.price();
            a.sortOrder = i;
            next.add(a);
        }
        c.addOns.clear();
        c.addOns.addAll(next);
    }

    // ---------- 老師 ----------

    @Transactional(readOnly = true)
    public List<TeacherDto> allTeachers() {
        return teachers.findAllByOrderById().stream().map(TeacherDto::of).toList();
    }

    @Transactional
    public TeacherDto saveTeacher(Long id, TeacherInput in) {
        Teacher t = id == null ? new Teacher() : teachers.findById(id).orElseThrow(() -> ApiException.notFound("這位老師"));
        t.name = in.name().strip();
        t.title = Objects.requireNonNullElse(in.title(), "").strip();
        t.bio = Objects.requireNonNullElse(in.bio(), "").strip();
        return TeacherDto.of(teachers.save(t));
    }

    @Transactional
    public void deleteTeacher(Long id) {
        Teacher t = teachers.findById(id).orElseThrow(() -> ApiException.notFound("這位老師"));
        if (courses.existsByTeacherId(id)) {
            throw ApiException.conflict("IN_USE", "這位老師還有課，請先把課換給別的老師");
        }
        teachers.delete(t);
    }

    // ---------- 教室資料 ----------

    @Transactional(readOnly = true)
    public InfoDto info() {
        return InfoDto.of(loadInfo());
    }

    @Transactional
    public InfoDto updateInfo(InfoInput in) {
        ClassroomInfo i = loadInfo();
        i.address = clean(in.address());
        i.phone = clean(in.phone());
        i.lineUrl = clean(in.lineUrl());
        i.hours = clean(in.hours());
        i.announcement = clean(in.announcement());
        return InfoDto.of(info.save(i));
    }

    private ClassroomInfo loadInfo() {
        return info.findById(1).orElseThrow(() -> ApiException.notFound("教室資料"));
    }

    private static String clean(String s) {
        return s == null ? "" : s.strip();
    }
}
