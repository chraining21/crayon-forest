package tw.crayonforest.catalog;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** 小白板：老闆自己改的教室資料，固定只有 id = 1 這一列。 */
@Entity
@Table(name = "classroom_info")
public class ClassroomInfo {

    @Id
    Integer id;

    String address;
    String phone;
    String lineUrl;
    String hours;
    String announcement;
}
