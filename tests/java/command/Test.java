public class Test {
    public static void main(String[] args) {
        var history = new EditorHistory();
        var value = new int[1];
        var spy = new EditorCommand() {
            @Override
            public void execute() {
                value[0]++;
            }

            @Override
            public void undo() {
                value[0]--;
            }
        };
        check(!history.undo());
        history.run(spy);
        check(value[0] == 1 && history.undo() && value[0] == 0 && !history.undo());
    }

    static void check(boolean ok) {
        if (!ok) {
            throw new AssertionError();
        }
    }
}
