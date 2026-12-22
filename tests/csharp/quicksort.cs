for (var n = 0; n < 200; n++)
{
    var items = Enumerable.Range(0, n % 40).Select(_ => Random.Shared.Next(10)).ToList();
    var expected = items.Order().ToList();
    QuickSort.Sort(items);
    Check(items.SequenceEqual(expected));
}
