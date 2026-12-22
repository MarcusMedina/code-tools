public sealed class CachedPriceSource(IPriceSource inner) : IPriceSource
{
    private readonly Dictionary<string, decimal> _cache = [];

    public decimal GetPrice(string sku)
    {
        if (!_cache.TryGetValue(sku, out var price))
            _cache[sku] = price = inner.GetPrice(sku);
        return price;
    }
}
