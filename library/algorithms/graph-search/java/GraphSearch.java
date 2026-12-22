import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.function.Function;

public final class GraphSearch {
    private GraphSearch() { }

    /** Visits nearest nodes first. */
    public static <T> List<T> breadthFirst(T start, Function<T, List<T>> neighbours) {
        var result = new ArrayList<T>();
        var seen = new HashSet<T>(List.of(start));
        var queue = new ArrayDeque<T>(List.of(start));
        while (!queue.isEmpty()) {
            T node = queue.remove();
            result.add(node);
            for (T next : neighbours.apply(node)) {
                if (seen.add(next)) {
                    queue.add(next);
                }
            }
        }
        return result;
    }

    /** Follows one branch to the end before the next. No recursion, so no stack overflow. */
    public static <T> List<T> depthFirst(T start, Function<T, List<T>> neighbours) {
        var result = new ArrayList<T>();
        var seen = new HashSet<T>();
        var stack = new ArrayDeque<T>(List.of(start));
        while (!stack.isEmpty()) {
            T node = stack.pop();
            if (!seen.add(node)) {
                continue;
            }
            result.add(node);
            var next = neighbours.apply(node);
            for (int i = next.size() - 1; i >= 0; i--) {
                stack.push(next.get(i));
            }
        }
        return result;
    }
}
