public static class GraphSearch
{
    /// <summary>Visits nearest nodes first.</summary>
    public static IEnumerable<T> BreadthFirst<T>(T start, Func<T, IEnumerable<T>> neighbours) where T : notnull
    {
        var seen = new HashSet<T> { start };
        var queue = new Queue<T>([start]);
        while (queue.TryDequeue(out var node))
        {
            yield return node;
            foreach (var next in neighbours(node))
                if (seen.Add(next)) queue.Enqueue(next);
        }
    }

    /// <summary>Follows one branch to the end before the next. No recursion, so no stack overflow.</summary>
    public static IEnumerable<T> DepthFirst<T>(T start, Func<T, IEnumerable<T>> neighbours) where T : notnull
    {
        var seen = new HashSet<T>();
        var stack = new Stack<T>([start]);
        while (stack.TryPop(out var node))
        {
            if (!seen.Add(node)) continue;
            yield return node;
            foreach (var next in neighbours(node).Reverse())
                stack.Push(next);
        }
    }
}
