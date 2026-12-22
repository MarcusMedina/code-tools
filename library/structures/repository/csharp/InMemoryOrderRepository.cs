using System.Collections.Concurrent;

public sealed class InMemoryOrderRepository : IOrderRepository
{
    private readonly ConcurrentDictionary<Guid, Order> _items = new();

    public Task SaveAsync(Order order, CancellationToken token = default)
    {
        _items[order.Id] = order;
        return Task.CompletedTask;
    }

    public Task<Order?> FindAsync(Guid id, CancellationToken token = default) =>
        Task.FromResult(_items.GetValueOrDefault(id));

    public Task<bool> DeleteAsync(Guid id, CancellationToken token = default) =>
        Task.FromResult(_items.TryRemove(id, out _));
}
