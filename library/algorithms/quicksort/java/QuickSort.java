import java.util.Collections;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

public final class QuickSort {
    private QuickSort() { }

    public static <T extends Comparable<? super T>> void sort(List<T> items) {
        sort(items, 0, items.size() - 1);
    }

    private static <T extends Comparable<? super T>> void sort(List<T> items, int low, int high) {
        if (low >= high) {
            return;
        }
        // A random pivot avoids the quadratic case on already sorted input.
        T pivot = items.get(ThreadLocalRandom.current().nextInt(low, high + 1));
        int i = low;
        int j = high;
        while (i <= j) {
            while (items.get(i).compareTo(pivot) < 0) {
                i++;
            }
            while (items.get(j).compareTo(pivot) > 0) {
                j--;
            }
            if (i <= j) {
                Collections.swap(items, i++, j--);
            }
        }
        sort(items, low, j);
        sort(items, i, high);
    }
}
