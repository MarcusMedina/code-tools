import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

public final class InMemoryOrderRepository implements OrderRepository {
    private final Map<UUID, Order> items = new ConcurrentHashMap<>();

    @Override
    public void save(Order order) {
        items.put(order.id(), order);
    }

    @Override
    public Optional<Order> find(UUID id) {
        return Optional.ofNullable(items.get(id));
    }

    @Override
    public boolean delete(UUID id) {
        return items.remove(id) != null;
    }
}
