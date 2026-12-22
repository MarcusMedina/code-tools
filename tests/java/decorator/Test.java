import java.math.BigDecimal;

public class Test {
    static void check(boolean ok) {
        if (!ok) throw new AssertionError();
    }

    public static void main(String[] args) throws Exception {
        var calls = new int[1];
        var cached = new CachedPriceSource(sku -> BigDecimal.valueOf(++calls[0]));
        cached.getPrice("a"); cached.getPrice("a");
        check(calls[0] == 1);
    }
}
