public sealed class StockChangedEventArgs(int quantity) : EventArgs
{
    public int Quantity { get; } = quantity;
}

public sealed class Stock
{
    private int _quantity;

    public event EventHandler<StockChangedEventArgs>? Changed;

    public void Set(int quantity)
    {
        if (quantity == _quantity) return;
        _quantity = quantity;
        Changed?.Invoke(this, new StockChangedEventArgs(quantity));
    }
}
