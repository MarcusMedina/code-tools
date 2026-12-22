var stock = new Stock();
var seen = new List<int>();
stock.Changed += (_, e) => seen.Add(e.Quantity);
stock.Set(5); stock.Set(5); stock.Set(3);
Check(seen.SequenceEqual([5, 3]));
