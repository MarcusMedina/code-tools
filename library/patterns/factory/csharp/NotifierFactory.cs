public sealed class EmailNotifier : INotifier
{
    public string Send(string message) => $"email: {message}";
}

public sealed class SmsNotifier : INotifier
{
    public string Send(string message) => $"sms: {message}";
}

public static class NotifierFactory
{
    public static INotifier Create(string channel) => channel.ToLowerInvariant() switch
    {
        "email" => new EmailNotifier(),
        "sms" => new SmsNotifier(),
        _ => throw new ArgumentException($"Unknown channel: {channel}", nameof(channel))
    };
}
