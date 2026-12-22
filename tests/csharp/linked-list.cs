var list = new LinkedChain<int>();
list.AddLast(2); list.AddFirst(1); list.AddLast(3);
Check(list.SequenceEqual(new[] { 1, 2, 3 }) && list.Count == 3 && list.Contains(2));
Check(list.Remove(3) && !list.Remove(9));
list.AddLast(4);
Check(list.Remove(1) && list.SequenceEqual(new[] { 2, 4 }));
Check(list.Remove(2) && list.Remove(4) && list.Count == 0);
list.AddLast(5);
Check(list.SequenceEqual(new[] { 5 }));
