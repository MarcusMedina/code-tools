import java.time.Duration;
import java.util.concurrent.TimeoutException;

public class Test {
    static void check(boolean ok) {
        if (!ok) throw new AssertionError();
    }

    public static void main(String[] args) throws Exception {
        var calls = new int[1];
        int value = Retry.withBackoff(() -> { if (++calls[0] < 3) throw new TimeoutException(); return calls[0]; }, e -> e instanceof TimeoutException, 4, Duration.ofMillis(1));
        check(value == 3);
    }
}
