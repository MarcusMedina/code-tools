import java.math.BigDecimal;

@FunctionalInterface
public interface ShippingStrategy {
    BigDecimal priceFor(BigDecimal kilos);
}
