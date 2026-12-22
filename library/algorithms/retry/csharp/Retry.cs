public static class Retry
{
    public static async Task<T> WithBackoffAsync<T>(
        Func<CancellationToken, Task<T>> action,
        Func<Exception, bool> isTransient,
        int attempts = 4,
        TimeSpan? firstDelay = null,
        CancellationToken token = default)
    {
        var delay = firstDelay ?? TimeSpan.FromMilliseconds(200);
        for (var attempt = 1; ; attempt++)
        {
            try
            {
                return await action(token);
            }
            catch (Exception e) when (attempt < attempts && isTransient(e))
            {
                // Jitter keeps many clients from retrying in step.
                await Task.Delay(delay * (0.5 + Random.Shared.NextDouble()), token);
                delay *= 2;
            }
        }
    }
}
