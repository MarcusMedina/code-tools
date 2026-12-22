// Generators where the reader decides the names: factory, strategy, chain of responsibility, linked list.
import { identifier, method, javaType, InputError, RESERVED, IMPORTS } from '../objects/logic.js';

const pascal = s => s[0].toUpperCase() + s.slice(1);
const camel = s => s[0].toLowerCase() + s.slice(1);
const OBJECT_METHODS = ['tostring', 'equals', 'gethashcode', 'hashcode', 'gettype', 'getclass', 'clone', 'finalize', 'wait', 'notify', 'notifyall'];
const rows = text => text.split('\n').map(l => l.trim().replace(/;$/, '')).filter(Boolean);

// "INotifier" and "Notifier" mean the same; C# adds the I back.
const typeName = (text, lang) => identifier(pascal(identifier(text.trim(), lang).replace(/^I(?=[A-Z])/, '')), lang);

function choices(text, lang) {
  const list = text.split(/[\n,]/).map(s => s.trim()).filter(Boolean).map(s => pascal(identifier(s, lang, true)));
  if (!list.length) throw new InputError('empty');
  const seen = new Set();
  for (const item of list) {
    if (seen.has(item.toLowerCase())) throw new InputError('duplicate', item);
    seen.add(item.toLowerCase());
  }
  return list;
}

function signatures(text, lang, taken) {
  const list = rows(text).map(line => method(line, lang));
  if (!list.length) throw new InputError('empty');
  const seen = new Set([...OBJECT_METHODS, ...taken.map(n => n.toLowerCase())]);
  return list.map(fn => {
    if (seen.has(fn.name.toLowerCase())) throw new InputError('duplicate', fn.name);
    seen.add(fn.name.toLowerCase());
    const java = lang === 'java';
    const safe = n => RESERVED[lang].includes(n) ? (java ? `${n}Value` : `@${n}`) : n;
    const type = t => java ? javaType(t) : t;
    const params = fn.params.map(p => ({ type: type(p.type), name: safe(p.name) }));
    const name = java ? camel(fn.name) : pascal(fn.name);
    const returns = type(fn.returns);
    return {
      name, returns,
      head: `${returns} ${name}(${params.map(p => `${p.type} ${p.name}`).join(', ')})`,
      call: `${name}(${params.map(p => p.name).join(', ')})`
    };
  });
}

function csharpFile(name, body) {
  return { file: `${name}.cs`, code: body };
}

function javaFile(name, body) {
  const imports = Object.entries(IMPORTS).filter(([type]) => new RegExp(`(?<![\\w.])${type}(?!\\w)`).test(body)).map(([, path]) => `import ${path};`);
  return { file: `${name}.java`, code: imports.length ? `${imports.sort().join('\n')}\n\n${body}` : body };
}

function unique(files) {
  const seen = new Set();
  for (const { file } of files) {
    if (seen.has(file.toLowerCase())) throw new InputError('duplicate', file);
    seen.add(file.toLowerCase());
  }
  return files;
}

// The switch from a key to an instance, shared by factory and strategy.
function selector(lang, key, name, factory, options) {
  const kind = `${name}Kind`;
  if (lang === 'java') {
    const arms = options.map(o => `            case ${key === 'enum' ? o.toUpperCase() : `"${o.toLowerCase()}"`} -> new ${o}${name}();`);
    if (key !== 'enum') arms.push(`            default -> throw new IllegalArgumentException("Unknown kind: " + kind);`);
    return [
      ...(key === 'enum' ? [javaFile(kind, `public enum ${kind} {\n    ${options.map(o => o.toUpperCase()).join(', ')}\n}\n`)] : []),
      javaFile(factory, `public final class ${factory} {\n    private ${factory}() {\n    }\n\n    public static ${name} create(${key === 'enum' ? kind : 'String'} kind) {\n        return switch (kind) {\n${arms.join('\n')}\n        };\n    }\n}\n`)
    ];
  }
  const arms = options.map(o => `        ${key === 'enum' ? `${kind}.${o}` : `"${o.toLowerCase()}"`} => new ${o}${name}(),`);
  arms.push('        _ => throw new ArgumentOutOfRangeException(nameof(kind), kind, "Unknown kind")');
  return [
    ...(key === 'enum' ? [csharpFile(kind, `public enum ${kind}\n{\n    ${options.join(', ')}\n}\n`)] : []),
    csharpFile(factory, `public static class ${factory}\n{\n    public static I${name} Create(${key === 'enum' ? kind : 'string'} kind) => kind switch\n    {\n${arms.join('\n')}\n    };\n}\n`)
  ];
}

function family(lang, name, options, methods) {
  const java = lang === 'java';
  const contract = java
    ? javaFile(name, `public interface ${name} {\n${methods.map(m => `    ${m.head};`).join('\n')}\n}\n`)
    : csharpFile(`I${name}`, `public interface I${name}\n{\n${methods.map(m => `    ${m.head};`).join('\n')}\n}\n`);
  const classes = options.map(o => java
    ? javaFile(`${o}${name}`, `public class ${o}${name} implements ${name} {\n${methods.map(m => `    @Override\n    public ${m.head} {\n        throw new UnsupportedOperationException();\n    }`).join('\n\n')}\n}\n`)
    : csharpFile(`${o}${name}`, `public sealed class ${o}${name} : I${name}\n{\n${methods.map(m => `    public ${m.head} => throw new NotImplementedException();`).join('\n')}\n}\n`));
  return [contract, ...classes];
}

function parts(language, values) {
  const name = typeName(values.name, language);
  const options = choices(values.options, language);
  const methods = signatures(values.methods, language, [name, `I${name}`, ...options.map(o => o + name)]);
  return { name, options, methods };
}

const factory = {
  fields: [['name', 'text', 'Notifier'], ['options', 'area', 'Email, Sms, Push'], ['methods', 'area', 'string Send(string message)'], ['key', 'key', 'enum']],
  generate(language, values) {
    const { name, options, methods } = parts(language, values);
    return unique([...family(language, name, options, methods), ...selector(language, values.key, name, `${name}Factory`, options)]);
  }
};

const strategy = {
  fields: [['name', 'text', 'ShippingStrategy'], ['options', 'area', 'PostNord, Bring'], ['methods', 'area', 'decimal Price(decimal weight)'], ['key', 'optionalKey', 'none']],
  generate(language, values) {
    const { name, options, methods } = parts(language, values);
    const context = `${name.replace(/(?<=.)Strategy$/, '')}Context`;
    if (methods.some(m => m.name.toLowerCase() === context.toLowerCase())) throw new InputError('duplicate', context);
    const forward = m => `${m.returns === 'void' ? '' : 'return '}strategy.${m.call};`;
    const holder = language === 'java'
      ? javaFile(context, `public class ${context} {\n    private final ${name} strategy;\n\n    public ${context}(${name} strategy) {\n        this.strategy = strategy;\n    }\n\n${methods.map(m => `    public ${m.head} {\n        ${forward(m).replace('strategy.', 'this.strategy.')}\n    }`).join('\n\n')}\n}\n`)
      : csharpFile(context, `public class ${context}\n{\n    private readonly I${name} _strategy;\n\n    public ${context}(I${name} strategy) => _strategy = strategy;\n\n${methods.map(m => `    public ${m.head} => _strategy.${m.call};`).join('\n')}\n}\n`);
    const select = values.key === 'none' ? [] : selector(language, values.key, name, `${name}Selector`, options);
    return unique([...family(language, name, options, methods), holder, ...select]);
  }
};

const chain = {
  fields: [['name', 'text', 'Approver'], ['options', 'area', 'TeamLead, Manager, Director'], ['methods', 'text', 'string Approve(decimal amount)']],
  generate(language, values) {
    const name = typeName(values.name, language);
    const options = choices(values.options, language);
    const [handle, ...rest] = signatures(values.methods, language, [name, 'SetNext', 'CanHandle', ...options.map(o => o + name)]);
    if (rest.length) throw new InputError('one');
    const builder = `${name}Chain`;
    const isVoid = handle.returns === 'void';
    const params = handle.head.slice(handle.head.indexOf('('));
    const args = handle.call.slice(handle.call.indexOf('('));
    const links = options.map(o => `new ${o}${name}()`);
    if (language === 'java') {
      const base = javaFile(name, `public abstract class ${name} {\n    private ${name} next;\n\n    /** Returns the next handler, so calls can be chained. */\n    public ${name} setNext(${name} next) {\n        this.next = next;\n        return next;\n    }\n\n    public ${handle.head} {\n        if (this.next == null) {\n            throw new IllegalStateException("No handler took the request");\n        }\n        ${isVoid ? '' : 'return '}this.next.${handle.call};\n    }\n}\n`);
      const classes = options.map(o => javaFile(`${o}${name}`, `public class ${o}${name} extends ${name} {\n    @Override\n    public ${handle.head} {\n        if (canHandle${args}) {\n            throw new UnsupportedOperationException();\n        }\n        ${isVoid ? '' : 'return '}super.${handle.call};\n    }\n\n    private boolean canHandle${params} {\n        return false; // TODO: when is this ${o}'s job?\n    }\n}\n`));
      const wire = links.slice(1).map((l, i) => `.setNext(${l})`).join('');
      const create = javaFile(builder, `public final class ${builder} {\n    private ${builder}() {\n    }\n\n    public static ${name} create() {\n        ${name} first = ${links[0]};\n${wire ? `        first${wire};\n` : ''}        return first;\n    }\n}\n`);
      return unique([base, ...classes, create]);
    }
    const base = csharpFile(name, `public abstract class ${name}\n{\n    private ${name}? _next;\n\n    /// <summary>Returns the next handler, so calls can be chained.</summary>\n    public ${name} SetNext(${name} next) => _next = next;\n\n    public virtual ${handle.head}\n    {\n        if (_next is null) throw new InvalidOperationException("No handler took the request");\n        ${isVoid ? '' : 'return '}_next.${handle.call};\n    }\n}\n`);
    const classes = options.map(o => csharpFile(`${o}${name}`, `public sealed class ${o}${name} : ${name}\n{\n    public override ${handle.head}\n    {\n        if (CanHandle${args}) throw new NotImplementedException();\n        ${isVoid ? '' : 'return '}base.${handle.call};\n    }\n\n    private bool CanHandle${params} => false; // TODO: when is this ${o}'s job?\n}\n`));
    const create = csharpFile(builder, `public static class ${builder}\n{\n    public static ${name} Create()\n    {\n        var first = ${links[0]};\n${links.length > 1 ? `        first${links.slice(1).map(l => `.SetNext(${l})`).join('')};\n` : ''}        return first;\n    }\n}\n`);
    return unique([base, ...classes, create]);
  }
};

const linkedList = {
  fields: [['name', 'text', 'LinkedChain'], ['element', 'text', ''], ['doubly', 'check', false]],
  generate(language, values) {
    const name = identifier(pascal(identifier(values.name.trim(), language)), language);
    const java = language === 'java';
    const wanted = values.element.trim();
    if (wanted && !/^[A-Za-z_][\w.]*$/.test(wanted)) throw new InputError('type', wanted);
    const boxed = { int: 'Integer', long: 'Long', double: 'Double', float: 'Float', boolean: 'Boolean', char: 'Character' };
    let item = wanted || 'T';
    if (java && wanted) { item = javaType(wanted); item = boxed[item] ?? item; }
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

export const builders = { factory, strategy, 'chain-of-responsibility': chain, 'linked-list': linkedList };

/** The values the form starts with. */
export const defaults = id => Object.fromEntries(builders[id].fields.map(([field, , value]) => [field, value]));
