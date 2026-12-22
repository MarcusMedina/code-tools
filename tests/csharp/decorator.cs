var source = new Counting();
var cached = new CachedPriceSource(source);
Check(cached.GetPrice("a") == 1 && cached.GetPrice("a") == 1 && source.Calls == 1);

sealed class Counting : IPriceSource
{
    public int Calls;
    public decimal GetPrice(string sku) => ++Calls;
}
