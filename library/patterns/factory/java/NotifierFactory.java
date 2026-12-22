import java.util.Locale;

public final class NotifierFactory {
    private NotifierFactory() { }

    public static Notifier create(String channel) {
        return switch (channel.toLowerCase(Locale.ROOT)) {
            case "email" -> message -> "email: " + message;
            case "sms" -> message -> "sms: " + message;
            default -> throw new IllegalArgumentException("Unknown channel: " + channel);
        };
    }
}
