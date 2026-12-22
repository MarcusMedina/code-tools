public sealed class StandardShipping : IShippingStrategy
{
    public decimal PriceFor(decimal kilos) => 49m + kilos * 5m;
}

public sealed class ExpressShipping : IShippingStrategy
{
    public decimal PriceFor(decimal kilos) => 99m + kilos * 10m;
}

public sealed class ShippingCalculator(IShippingStrategy strategy)
{
    public decimal Total(decimal goods, decimal kilos) => goods + strategy.PriceFor(kilos);
}
