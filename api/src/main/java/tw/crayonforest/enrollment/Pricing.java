package tw.crayonforest.enrollment;

import java.util.List;

/** 報名金額只在後端算：方案價 − 手足折扣（學費 10%，四捨五入）＋ 加購。 */
public final class Pricing {

    private Pricing() {}

    public static final int SIBLING_PERCENT_OFF = 10;

    public record Quote(int tuition, int discount, int addOns, int total) {}

    public static Quote quote(int planPrice, List<Integer> addOnPrices, boolean sibling) {
        int discount = sibling ? Math.round(planPrice * SIBLING_PERCENT_OFF / 100f) : 0;
        int addOns = addOnPrices.stream().mapToInt(Integer::intValue).sum();
        return new Quote(planPrice, discount, addOns, planPrice - discount + addOns);
    }
}
