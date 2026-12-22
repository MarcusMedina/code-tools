import java.math.BigDecimal;

@FunctionalInterface
public interface PriceSource {
    BigDecimal getPrice(String sku);
}
