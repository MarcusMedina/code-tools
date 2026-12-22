var repo = new InMemoryOrderRepository();
var order = new Order(Guid.NewGuid(), "Ada", 10);
await repo.SaveAsync(order);
Check(await repo.FindAsync(order.Id) == order);
Check(await repo.DeleteAsync(order.Id) && await repo.FindAsync(order.Id) is null);
