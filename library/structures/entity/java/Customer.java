import java.util.UUID;
import lombok.EqualsAndHashCode;
import lombok.Getter;

@Getter
@EqualsAndHashCode(of = "id")
public final class Customer {
    private final UUID id;
    private String name;

    public Customer(String name) {
        this(UUID.randomUUID(), name);
    }

    public Customer(UUID id, String name) {
        this.id = id;
        this.name = require(name);
    }

    public void rename(String name) {
        this.name = require(name);
    }

    private static String require(String name) {
        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException("A name is required.");
        }
        return name;
    }
}
