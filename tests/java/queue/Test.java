public class Test {
    public static void main(String[] args) {
        var queue = new RingQueue<Integer>();
        for (var i = 0; i < 3; i++) {
            queue.enqueue(i);
        }
        check(queue.dequeue() == 0 && queue.dequeue() == 1);
        for (var i = 3; i < 12; i++) {
            queue.enqueue(i);
        }
        for (var i = 2; i < 12; i++) {
            check(queue.dequeue() == i);
        }
        check(queue.size() == 0);
    }

    static void check(boolean ok) {
        if (!ok) {
            throw new AssertionError();
        }
    }
}
