public static class QuickSort
{
    public static void Sort<T>(IList<T> items) where T : IComparable<T> => Sort(items, 0, items.Count - 1);

    private static void Sort<T>(IList<T> items, int low, int high) where T : IComparable<T>
    {
        if (low >= high) return;

        // A random pivot avoids the quadratic case on already sorted input.
        var pivot = items[Random.Shared.Next(low, high + 1)];
        var (i, j) = (low, high);
        while (i <= j)
        {
            while (items[i].CompareTo(pivot) < 0) i++;
            while (items[j].CompareTo(pivot) > 0) j--;
            if (i > j) break;
            (items[i], items[j]) = (items[j], items[i]);
            i++;
            j--;
        }
        Sort(items, low, j);
        Sort(items, i, high);
    }
}
