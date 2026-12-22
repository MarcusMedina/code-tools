var graph = new Dictionary<int, int[]> { [1] = [2, 3], [2] = [4], [3] = [4], [4] = [1] };
Check(GraphSearch.BreadthFirst(1, n => graph[n]).SequenceEqual([1, 2, 3, 4]));
Check(GraphSearch.DepthFirst(1, n => graph[n]).SequenceEqual([1, 2, 4, 3]));
