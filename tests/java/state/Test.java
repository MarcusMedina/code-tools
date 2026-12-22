public class Test {
    public static void main(String[] args) {
        var order = new Order();
        try {
            order.ship();
            throw new AssertionError("expected not allowed");
        } catch (IllegalStateException expected) {
            // nothing is allowed until a state overrides it
        }
        order.transitionTo(new PaidOrderState());
        if (!(order.state() instanceof PaidOrderState)) {
            throw new AssertionError();
        }
    }
}
