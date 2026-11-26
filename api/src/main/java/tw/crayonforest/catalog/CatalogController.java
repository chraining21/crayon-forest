package tw.crayonforest.catalog;

import static tw.crayonforest.catalog.CatalogDtos.*;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
class CatalogController {

    private final CatalogService service;

    CatalogController(CatalogService service) {
        this.service = service;
    }

    @GetMapping("/api/public/catalog")
    CatalogDto catalog() {
        return service.publicCatalog();
    }

    // ---------- 後台（SecurityConfig 要求登入） ----------

    @GetMapping("/api/admin/courses")
    List<CourseDto> courses() {
        return service.allCourses();
    }

    @PostMapping("/api/admin/courses")
    @ResponseStatus(HttpStatus.CREATED)
    CourseDto createCourse(@Valid @RequestBody CourseInput in) {
        return service.createCourse(in);
    }

    @PutMapping("/api/admin/courses/{id}")
    CourseDto updateCourse(@PathVariable Long id, @Valid @RequestBody CourseInput in) {
        return service.updateCourse(id, in);
    }

    @DeleteMapping("/api/admin/courses/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void deleteCourse(@PathVariable Long id) {
        service.deleteCourse(id);
    }

    @GetMapping("/api/admin/teachers")
    List<TeacherDto> teachers() {
        return service.allTeachers();
    }

    @PostMapping("/api/admin/teachers")
    @ResponseStatus(HttpStatus.CREATED)
    TeacherDto createTeacher(@Valid @RequestBody TeacherInput in) {
        return service.saveTeacher(null, in);
    }

    @PutMapping("/api/admin/teachers/{id}")
    TeacherDto updateTeacher(@PathVariable Long id, @Valid @RequestBody TeacherInput in) {
        return service.saveTeacher(id, in);
    }

    @DeleteMapping("/api/admin/teachers/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void deleteTeacher(@PathVariable Long id) {
        service.deleteTeacher(id);
    }

    @GetMapping("/api/admin/info")
    InfoDto info() {
        return service.info();
    }

    @PutMapping("/api/admin/info")
    InfoDto updateInfo(@Valid @RequestBody InfoInput in) {
        return service.updateInfo(in);
    }
}
