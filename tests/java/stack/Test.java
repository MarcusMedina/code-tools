public class Test {
    public static void main(String[] args) {
        var stack = new ArrayStack<Integer>();
        for (var i = 0; i < 10; i++) {
            stack.push(i);
        }
        check(stack.size() == 10 && stack.peek() == 9);
        for (var i = 9; i >= 0; i--) {
            check(stack.pop() == i);
        }
        check(stack.size() == 0);
    }

    static void check(boolean ok) {
        if (!ok) {
            throw new AssertionError();
        }
    }
}
