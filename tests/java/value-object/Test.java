import java.math.BigDecimal;

public class Test {
    static void check(boolean ok) {
        if (!ok) throw new AssertionError();
    }

    public static void main(String[] args) throws Exception {
        check(new Money(BigDecimal.ONE, "sek").add(new Money(BigDecimal.valueOf(2), "SEK")).equals(new Money(BigDecimal.valueOf(3), "SEK")));
    }
}
