public class Test {
    static void check(boolean ok) {
        if (!ok) throw new AssertionError();
    }

    public static void main(String[] args) throws Exception {
        check(NotifierFactory.create("SMS").send("hi").equals("sms: hi"));
    }
}
