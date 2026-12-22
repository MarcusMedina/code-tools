import java.util.ArrayList;
import java.util.List;

public class Test {
    static void check(boolean ok) {
        if (!ok) throw new AssertionError();
    }

    public static void main(String[] args) throws Exception {
        var stock = new Stock();
        var seen = new ArrayList<Integer>();
        var unsubscribe = stock.subscribe(seen::add);
        stock.set(5); stock.set(5); stock.set(3); unsubscribe.run(); stock.set(9);
        check(seen.equals(List.of(5, 3)));
    }
}
