Check(new Money(1, "sek").Add(new Money(2, "SEK")) == new Money(3, "SEK"));
Throws<InvalidOperationException>(() => new Money(1, "SEK").Add(new Money(1, "EUR")));
