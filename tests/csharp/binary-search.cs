int[] items = [1, 3, 5, 7];
foreach (var i in Enumerable.Range(0, 4)) Check(BinarySearch.IndexOf(items, items[i]) == i);
Check(BinarySearch.IndexOf(items, 4) == -1 && BinarySearch.IndexOf(Array.Empty<int>(), 1) == -1);
