import java.util.List;
import java.util.Map;

public class Test {
    static void check(boolean ok) {
        if (!ok) throw new AssertionError();
    }

    public static void main(String[] args) throws Exception {
        var graph = Map.of(1, List.of(2, 3), 2, List.of(4), 3, List.of(4), 4, List.of(1));
        check(GraphSearch.breadthFirst(1, graph::get).equals(List.of(1, 2, 3, 4)));
        check(GraphSearch.depthFirst(1, graph::get).equals(List.of(1, 2, 4, 3)));
    }
}
