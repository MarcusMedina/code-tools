var order = new Order();
Check(order.State is NewOrderState);
Throws<InvalidOperationException>(() => order.Ship());
order.TransitionTo(new PaidOrderState());
Check(order.State is PaidOrderState);
