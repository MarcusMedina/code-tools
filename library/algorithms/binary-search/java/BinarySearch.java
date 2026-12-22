import java.util.List;

public final class BinarySearch {
    private BinarySearch() { }

    /** Index of the target in a sorted list, or -1. */
    public static <T extends Comparable<? super T>> int indexOf(List<T> sorted, T target) {
        int low = 0;
        int high = sorted.size() - 1;
        while (low <= high) {
            int middle = (low + high) >>> 1;
            int order = sorted.get(middle).compareTo(target);
            if (order == 0) {
                return middle;
            }
            if (order < 0) {
                low = middle + 1;
            } else {
                high = middle - 1;
            }
        }
        return -1;
    }
}
