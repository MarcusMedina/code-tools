import java.math.BigDecimal;

public class Test {
    static void check(boolean ok) {
        if (!ok) throw new AssertionError();
    }

    public static void main(String[] args) throws Exception {
        var calculator = new ShippingCalculator(ShippingCalculator.STANDARD);
        check(calculator.total(BigDecimal.valueOf(100), BigDecimal.valueOf(2)).intValue() == 159);
    }
}
