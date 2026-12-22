import java.math.BigDecimal;
import java.util.Locale;

public record Money(BigDecimal amount, String currency) {
    public Money {
        if (amount.signum() < 0) {
            throw new IllegalArgumentException("Amount cannot be negative.");
        }
        if (currency.length() != 3) {
            throw new IllegalArgumentException("Use an ISO 4217 code.");
        }
        currency = currency.toUpperCase(Locale.ROOT);
        amount = amount.stripTrailingZeros();
    }

    public Money add(Money other) {
        if (!currency.equals(other.currency)) {
            throw new IllegalStateException("Currencies differ.");
        }
        return new Money(amount.add(other.amount), currency);
    }
}
