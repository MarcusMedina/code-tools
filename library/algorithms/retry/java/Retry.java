import java.time.Duration;
import java.util.concurrent.Callable;
import java.util.concurrent.ThreadLocalRandom;
import java.util.function.Predicate;

public final class Retry {
    private Retry() { }

    public static <T> T withBackoff(Callable<T> action, Predicate<Exception> isTransient, int attempts, Duration firstDelay) throws Exception {
        long delay = firstDelay.toMillis();
        for (int attempt = 1; ; attempt++) {
            try {
                return action.call();
            } catch (Exception e) {
                if (attempt >= attempts || !isTransient.test(e)) {
                    throw e;
                }
                // Jitter keeps many clients from retrying in step.
                Thread.sleep((long) (delay * (0.5 + ThreadLocalRandom.current().nextDouble())));
                delay *= 2;
            }
        }
    }
}
