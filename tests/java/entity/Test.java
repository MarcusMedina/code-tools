public class Test {
    static void check(boolean ok) {
        if (!ok) throw new AssertionError();
    }

    public static void main(String[] args) throws Exception {
        var a = new Customer("Ada");
        check(!a.equals(new Customer("Ada")) && a.equals(new Customer(a.getId(), "Other")));
    }
}
