import { identifier, InputError, pascal, typeName, choices, signatures, csharpFile, javaFile, unique, selector, family, parts, elementType } from './common.js';

export const linkedList = {
  fields: [['name', 'text', 'LinkedChain'], ['element', 'text', ''], ['doubly', 'check', false]],
  generate(language, values) {
    const name = identifier(pascal(identifier(values.name.trim(), language)), language);
    const java = language === 'java';
    const wanted = elementType(values.element, language);
    const item = wanted || 'T';
    if ([name, 'Node'].includes(item)) throw new InputError('duplicate', item);
    if (name === 'Node') throw new InputError('duplicate', name);
    const generic = wanted ? '' : '<T>';
    const d = values.doubly;
    if (java) {
      const code = `import java.util.Iterator;
import java.util.NoSuchElementException;
import java.util.Objects;

public class ${name}${generic} implements Iterable<${item}> {
    private static final class Node${generic} {
        private final ${item} value;
        private Node${generic} next;
${d ? `        private Node${generic} previous;\n` : ''}
        private Node(${item} value) {
            this.value = value;
        }
    }

    private Node${generic} head;
    private Node${generic} tail;
    private int count;

    public int size() {
        return this.count;
    }

    public void addFirst(${item} value) {
        var node = new Node${wanted ? '' : '<>'}(value);
        node.next = this.head;
${d ? '        if (this.head != null) {\n            this.head.previous = node;\n        }\n' : ''}        this.head = node;
        if (this.tail == null) {
            this.tail = node;
        }
        this.count++;
    }

    public void addLast(${item} value) {
        if (this.tail == null) {
            addFirst(value);
            return;
        }
        var node = new Node${wanted ? '' : '<>'}(value);
${d ? '        node.previous = this.tail;\n' : ''}        this.tail.next = node;
        this.tail = node;
        this.count++;
    }

    /** Removes the first match. */
    public boolean remove(${item} value) {
        Node${generic} previous = null;
        for (var node = this.head; node != null; previous = node, node = node.next) {
            if (!Objects.equals(node.value, value)) {
                continue;
            }
            if (previous == null) {
                this.head = node.next;
            } else {
                previous.next = node.next;
            }
            if (node.next == null) {
                this.tail = previous;
            }${d ? ' else {\n                node.next.previous = previous;\n            }' : ''}
            this.count--;
            return true;
        }
        return false;
    }

    public boolean contains(${item} value) {
        for (var item : this) {
            if (Objects.equals(item, value)) {
                return true;
            }
        }
        return false;
    }

    @Override
    public Iterator<${item}> iterator() {
        return walk(this.head, false);
    }
${d ? `\n    public Iterable<${item}> reversed() {\n        return () -> walk(this.tail, true);\n    }\n` : ''}
    private Iterator<${item}> walk(Node${generic} start, boolean backwards) {
        return new Iterator<>() {
            private Node${generic} node = start;

            @Override
            public boolean hasNext() {
                return this.node != null;
            }

            @Override
            public ${item} next() {
                if (this.node == null) {
                    throw new NoSuchElementException();
                }
                var value = this.node.value;
                this.node = ${d ? 'backwards ? this.node.previous : this.node.next' : 'this.node.next'};
                return value;
            }
        };
    }
}
`;
      return [javaFile(name, code)];
    }
    const code = `using System.Collections;

public class ${name}${generic} : IEnumerable<${item}>
{
    private sealed class Node
    {
        public Node(${item} value) => Value = value;
        public ${item} Value { get; }
        public Node? Next { get; set; }
${d ? '        public Node? Previous { get; set; }\n' : ''}    }

    private Node? _head;
    private Node? _tail;

    public int Count { get; private set; }

    public void AddFirst(${item} value)
    {
        var node = new Node(value) { Next = _head };
${d ? '        if (_head is not null) _head.Previous = node;\n' : ''}        _head = node;
        _tail ??= node;
        Count++;
    }

    public void AddLast(${item} value)
    {
        if (_tail is null)
        {
            AddFirst(value);
            return;
        }
        var node = new Node(value)${d ? ' { Previous = _tail }' : ''};
        _tail.Next = node;
        _tail = node;
        Count++;
    }

    /// <summary>Removes the first match.</summary>
    public bool Remove(${item} value)
    {
        Node? previous = null;
        for (var node = _head; node is not null; previous = node, node = node.Next)
        {
            if (!EqualityComparer<${item}>.Default.Equals(node.Value, value)) continue;
            if (previous is null) _head = node.Next;
            else previous.Next = node.Next;
            if (node.Next is null) _tail = previous;
${d ? '            else node.Next.Previous = previous;\n' : ''}            Count--;
            return true;
        }
        return false;
    }

    public bool Contains(${item} value) => this.Any(item => EqualityComparer<${item}>.Default.Equals(item, value));

    public IEnumerator<${item}> GetEnumerator()
    {
        for (var node = _head; node is not null; node = node.Next) yield return node.Value;
    }

    IEnumerator IEnumerable.GetEnumerator() => GetEnumerator();
${d ? `\n    public IEnumerable<${item}> Reversed()\n    {\n        for (var node = _tail; node is not null; node = node.Previous) yield return node.Value;\n    }\n` : ''}}
`;
    return [csharpFile(name, code)];
  }
};

