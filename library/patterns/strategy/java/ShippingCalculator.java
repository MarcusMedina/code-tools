import java.math.BigDecimal;

public final class ShippingCalculator {
    public static final ShippingStrategy STANDARD = kilos -> BigDecimal.valueOf(49).add(kilos.multiply(BigDecimal.valueOf(5)));
    public static final ShippingStrategy EXPRESS = kilos -> BigDecimal.valueOf(99).add(kilos.multiply(BigDecimal.TEN));

    private final ShippingStrategy strategy;

    public ShippingCalculator(ShippingStrategy strategy) {
        this.strategy = strategy;
    }

    public BigDecimal total(BigDecimal goods, BigDecimal kilos) {
        return goods.add(strategy.priceFor(kilos));
    }
}
