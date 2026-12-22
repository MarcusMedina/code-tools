public static class BinarySearch
{
    /// <summary>Index of the target in a sorted list, or -1.</summary>
    public static int IndexOf<T>(IReadOnlyList<T> sorted, T target) where T : IComparable<T>
    {
        var low = 0;
        var high = sorted.Count - 1;
        while (low <= high)
        {
            var middle = low + (high - low) / 2;
            var order = sorted[middle].CompareTo(target);
            if (order == 0) return middle;
            if (order < 0) low = middle + 1;
            else high = middle - 1;
        }
        return -1;
    }
}
