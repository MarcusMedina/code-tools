import java.util.ArrayList;
import java.util.List;

public class Test {
    static void check(boolean ok) {
        if (!ok) throw new AssertionError();
    }

    public static void main(String[] args) throws Exception {
        var random = new java.util.Random(1);
        for (int n = 0; n < 200; n++) {
            var items = new ArrayList<Integer>();
            for (int i = 0; i < n % 40; i++) items.add(random.nextInt(10));
            var expected = new ArrayList<>(items);
            expected.sort(null);
            QuickSort.sort(items);
            check(items.equals(expected));
        }
    }
}
