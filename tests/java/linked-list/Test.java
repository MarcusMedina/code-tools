import java.util.ArrayList;
import java.util.List;

public class Test {
    public static void main(String[] args) {
        var list = new LinkedChain<Integer>();
        list.addLast(2);
        list.addFirst(1);
        list.addLast(3);
        check(all(list).equals(List.of(1, 2, 3)) && list.size() == 3 && list.contains(2));
        check(list.remove(3) && !list.remove(9));
        list.addLast(4);
        check(list.remove(1) && all(list).equals(List.of(2, 4)));
        check(list.remove(2) && list.remove(4) && list.size() == 0);
        list.addLast(5);
        check(all(list).equals(List.of(5)));
    }

    static List<Integer> all(Iterable<Integer> source) {
        var result = new ArrayList<Integer>();
        source.forEach(result::add);
        return result;
    }

    static void check(boolean ok) {
        if (!ok) {
            throw new AssertionError();
        }
    }
}
