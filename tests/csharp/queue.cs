var queue = new RingQueue<int>();
// Wrap around before growing, so both paths are used.
for (var i = 0; i < 3; i++) queue.Enqueue(i);
Check(queue.Dequeue() == 0 && queue.Dequeue() == 1);
for (var i = 3; i < 12; i++) queue.Enqueue(i);
for (var i = 2; i < 12; i++) Check(queue.Dequeue() == i);
Check(queue.Count == 0);
Throws<InvalidOperationException>(() => queue.Dequeue());
