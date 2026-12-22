var context = new ShippingContext(new FlatShipping());
Check(context.Price(3m) == 49m);
Throws<NotImplementedException>(() => new ShippingContext(new BringShippingStrategy()).Price(1m));

class FlatShipping : IShippingStrategy { public decimal Price(decimal weight) => 49m; }
