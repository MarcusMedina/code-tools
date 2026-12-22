import java.math.BigDecimal;

public class Test {
    public static void main(String[] args) {
        ShippingStrategy flat = weight -> BigDecimal.TEN;
        if (!new ShippingContext(flat).price(BigDecimal.ONE).equals(BigDecimal.TEN)) {
            throw new AssertionError();
        }
    }
}
