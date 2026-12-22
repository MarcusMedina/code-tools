// Stack and queue on a plain array, complete implementations.
import { identifier, InputError, pascal, csharpFile, javaFile, elementType } from './common.js';

function shape(language, values) {
  const name = identifier(pascal(identifier(values.name.trim(), language)), language);
  const wanted = elementType(values.element, language);
  if (wanted === name) throw new InputError('duplicate', name);
  return { name, generic: wanted ? '' : '<T>', item: wanted || 'T' };
}

export const stack = {
  fields: [['name', 'text', 'ArrayStack'], ['element', 'text', '']],
  generate(language, values) {
    const { name, generic, item } = shape(language, values);
    if (language === 'java') {
      return [javaFile(name, `import java.util.Arrays;
import java.util.NoSuchElementException;

public class ${name}${generic} {
    private Object[] items = new Object[4];
    private int count;

    public int size() {
        return this.count;
    }

    public void push(${item} value) {
        if (this.count == this.items.length) {
            this.items = Arrays.copyOf(this.items, this.count * 2);
        }
        this.items[this.count++] = value;
    }

    public ${item} pop() {
        var value = peek();
        this.items[--this.count] = null;
        return value;
    }

    @SuppressWarnings("unchecked")
    public ${item} peek() {
        if (this.count == 0) {
            throw new NoSuchElementException("The stack is empty");
        }
        return (${item}) this.items[this.count - 1];
    }
}
`)];
    }
    return [csharpFile(name, `public class ${name}${generic}
{
    private ${item}[] _items = new ${item}[4];

    public int Count { get; private set; }

    public void Push(${item} value)
    {
        if (Count == _items.Length) Array.Resize(ref _items, Count * 2);
        _items[Count++] = value;
    }

    public ${item} Pop()
    {
        var value = Peek();
        _items[--Count] = default!;
        return value;
    }

    public ${item} Peek() => Count > 0 ? _items[Count - 1] : throw new InvalidOperationException("The stack is empty");
}
`)];
  }
};

export const queue = {
  fields: [['name', 'text', 'RingQueue'], ['element', 'text', '']],
  generate(language, values) {
    const { name, generic, item } = shape(language, values);
    if (language === 'java') {
      return [javaFile(name, `import java.util.NoSuchElementException;

/** A circular buffer: the first element moves instead of the whole array. */
public class ${name}${generic} {
    private Object[] items = new Object[4];
    private int first;
    private int count;

    public int size() {
        return this.count;
    }

    public void enqueue(${item} value) {
        if (this.count == this.items.length) {
            grow();
        }
        this.items[(this.first + this.count) % this.items.length] = value;
        this.count++;
    }

    public ${item} dequeue() {
        var value = peek();
        this.items[this.first] = null;
        this.first = (this.first + 1) % this.items.length;
        this.count--;
        return value;
    }

    @SuppressWarnings("unchecked")
    public ${item} peek() {
        if (this.count == 0) {
            throw new NoSuchElementException("The queue is empty");
        }
        return (${item}) this.items[this.first];
    }

    private void grow() {
        var bigger = new Object[this.items.length * 2];
        for (var i = 0; i < this.count; i++) {
            bigger[i] = this.items[(this.first + i) % this.items.length];
        }
        this.items = bigger;
        this.first = 0;
    }
}
`)];
    }
    return [csharpFile(name, `/// <summary>A circular buffer: the first element moves instead of the whole array.</summary>
public class ${name}${generic}
{
    private ${item}[] _items = new ${item}[4];
    private int _first;

    public int Count { get; private set; }

    public void Enqueue(${item} value)
    {
        if (Count == _items.Length) Grow();
        _items[(_first + Count) % _items.Length] = value;
        Count++;
    }

    public ${item} Dequeue()
    {
        var value = Peek();
        _items[_first] = default!;
        _first = (_first + 1) % _items.Length;
        Count--;
        return value;
    }

    public ${item} Peek() => Count > 0 ? _items[_first] : throw new InvalidOperationException("The queue is empty");

    private void Grow()
    {
        var bigger = new ${item}[_items.Length * 2];
        for (var i = 0; i < Count; i++) bigger[i] = _items[(_first + i) % _items.Length];
        _items = bigger;
        _first = 0;
    }
}
`)];
  }
};
