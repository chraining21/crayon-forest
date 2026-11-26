package tw.crayonforest.enrollment;

/** 狀態改變後（交易成功提交後）發出，LINE 通知會接這個事件。 */
public record StatusChanged(Long enrollmentId, EnrollmentStatus from, EnrollmentStatus to) {}
