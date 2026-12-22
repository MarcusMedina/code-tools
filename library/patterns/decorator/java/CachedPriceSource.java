import java.math.BigDecimal;
import java.util.HashMap;
import java.util.Map;

public final class CachedPriceSource implements PriceSource {
    private final PriceSource inner;
    private final Map<String, BigDecimal> cache = new HashMap<>();

    public CachedPriceSource(PriceSource inner) {
        this.inner = inner;
    }

    @Override
    public BigDecimal getPrice(String sku) {
        return cache.computeIfAbsent(sku, inner::getPrice);
    }
}
