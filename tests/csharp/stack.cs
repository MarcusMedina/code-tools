var stack = new ArrayStack<int>();
for (var i = 0; i < 10; i++) stack.Push(i);
Check(stack.Count == 10 && stack.Peek() == 9);
for (var i = 9; i >= 0; i--) Check(stack.Pop() == i);
Throws<InvalidOperationException>(() => stack.Pop());
