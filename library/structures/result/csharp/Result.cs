public sealed class Result<T>
{
    private readonly T? _value;
    private readonly string? _error;

    public bool IsSuccess => _error is null;

    private Result(T? value, string? error) => (_value, _error) = (value, error);

    public static Result<T> Ok(T value) => new(value, null);
    public static Result<T> Fail(string error) => new(default, error);

    public TOut Match<TOut>(Func<T, TOut> ok, Func<string, TOut> fail) =>
        IsSuccess ? ok(_value!) : fail(_error!);
}
