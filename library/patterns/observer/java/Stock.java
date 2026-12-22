import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.function.IntConsumer;

public final class Stock {
    private final List<IntConsumer> listeners = new CopyOnWriteArrayList<>();
    private int quantity;

    /** Returns a handle that unsubscribes the listener. */
    public Runnable subscribe(IntConsumer listener) {
        listeners.add(listener);
        return () -> listeners.remove(listener);
    }

    public void set(int value) {
        if (value == quantity) {
            return;
        }
        quantity = value;
        listeners.forEach(listener -> listener.accept(value));
    }
}
