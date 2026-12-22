var calls = 0;
Task<int> Flaky(CancellationToken _) => ++calls < 3 ? throw new TimeoutException() : Task.FromResult(calls);
Check(await Retry.WithBackoffAsync(Flaky, e => e is TimeoutException, 4, TimeSpan.FromMilliseconds(1)) == 3);
calls = 0;
try { await Retry.WithBackoffAsync(Flaky, _ => false); Check(false); }
catch (TimeoutException) { Check(calls == 1); }
