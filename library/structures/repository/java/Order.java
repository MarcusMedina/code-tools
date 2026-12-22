import java.math.BigDecimal;
import java.util.UUID;

public record Order(UUID id, String customer, BigDecimal total) { }
