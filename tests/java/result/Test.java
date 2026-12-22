public class Test {
    static void check(boolean ok) {
        if (!ok) throw new AssertionError();
    }

    public static void main(String[] args) throws Exception {
        Result<Integer> ok = new Result.Ok<>(2);
        Result<Integer> fail = new Result.Fail<>("no");
        check(ok.match(v -> v * 2, e -> 0) == 4);
        check(fail.match(v -> "", e -> e).equals("no"));
    }
}
