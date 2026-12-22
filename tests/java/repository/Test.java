import java.math.BigDecimal;
import java.util.UUID;

public class Test {
    static void check(boolean ok) {
        if (!ok) throw new AssertionError();
    }

    public static void main(String[] args) throws Exception {
        var repo = new InMemoryOrderRepository();
        var order = new Order(UUID.randomUUID(), "Ada", BigDecimal.TEN);
        repo.save(order);
        check(repo.find(order.id()).orElseThrow().equals(order));
        check(repo.delete(order.id()) && repo.find(order.id()).isEmpty());
    }
}
