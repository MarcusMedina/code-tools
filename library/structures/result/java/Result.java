import java.util.function.Function;

public sealed interface Result<T> {
    record Ok<T>(T value) implements Result<T> { }
    record Fail<T>(String error) implements Result<T> { }

    default <R> R match(Function<T, R> ok, Function<String, R> fail) {
        if (this instanceof Ok<T> success) {
            return ok.apply(success.value());
        }
        return fail.apply(((Fail<T>) this).error());
    }
}
