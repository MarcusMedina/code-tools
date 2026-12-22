import java.util.List;

public class Test {
    static void check(boolean ok) {
        if (!ok) throw new AssertionError();
    }

    public static void main(String[] args) throws Exception {
        var items = List.of(1, 3, 5, 7);
        for (int i = 0; i < 4; i++) check(BinarySearch.indexOf(items, items.get(i)) == i);
        check(BinarySearch.indexOf(items, 4) == -1);
    }
}
