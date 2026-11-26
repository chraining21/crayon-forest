package tw.crayonforest.catalog;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Entity
public class Course {

    public enum AgeGroup {
        TODDLER(4, 6),
        KIDS(7, 12);

        public final int min;
        public final int max;

        AgeGroup(int min, int max) {
            this.min = min;
            this.max = max;
        }

        public boolean accepts(int age) {
            return age >= min && age <= max;
        }
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    Long id;

    String name;
    String summary;

    @Enumerated(EnumType.STRING)
    AgeGroup ageGroup;

    Long teacherId;
    String schedule;
    int capacity;
    int enrolled;
    String art;
    boolean published;

    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "course_id", nullable = false)
    @OrderBy("sortOrder")
    List<Plan> plans = new ArrayList<>();

    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "course_id", nullable = false)
    @OrderBy("sortOrder")
    List<AddOn> addOns = new ArrayList<>();

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getSchedule() {
        return schedule;
    }

    public AgeGroup getAgeGroup() {
        return ageGroup;
    }

    public boolean isPublished() {
        return published;
    }

    public Optional<Plan> plan(Long planId) {
        return plans.stream().filter(p -> p.id.equals(planId)).findFirst();
    }

    public List<AddOn> getAddOns() {
        return addOns;
    }
}
