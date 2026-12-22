public interface IOrderRepository
{
    Task SaveAsync(Order order, CancellationToken token = default);
    Task<Order?> FindAsync(Guid id, CancellationToken token = default);
    Task<bool> DeleteAsync(Guid id, CancellationToken token = default);
}
