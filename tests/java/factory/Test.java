public class Test {
    public static void main(String[] args) {
        check(NotifierFactory.create(NotifierKind.EMAIL) instanceof EmailNotifier);
        check(NotifierFactory.create(NotifierKind.PUSH) instanceof PushNotifier);
    }

    static void check(boolean ok) {
        if (!ok) {
            throw new AssertionError();
        }
    }
}
