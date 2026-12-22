import { InputError, typeName, choices, signatures, csharpFile, javaFile, unique, elementType } from './common.js';

export const state = {
  fields: [['name', 'text', 'Order'], ['options', 'area', 'New, Paid, Shipped'], ['methods', 'area', 'void Pay()\nvoid Ship()']],
  generate(language, values) {
    const name = typeName(values.name, language);
    const options = choices(values.options, language);
    const base = `${name}State`;
    const classes = options.map(o => o + base);
    const actions = signatures(values.methods, language, [name, base, 'State', 'TransitionTo', ...classes]);
    const inner = actions.map(a => {
      const params = a.head.slice(a.head.indexOf('(') + 1, -1);
      const args = a.call.slice(a.call.indexOf('(') + 1, -1);
      if (/\bcontext\b/.test(args)) throw new InputError('duplicate', 'context');
      return {
        ...a,
        inState: `${a.returns} ${a.name}(${[`${name} context`, params].filter(Boolean).join(', ')})`,
        forward: `${a.name}(${['this', args].filter(Boolean).join(', ')})`
      };
    });
    const hint = `// Override what is allowed here, and call context.${language === 'java' ? 'transitionTo' : 'TransitionTo'}(...).`;
    if (language === 'java') {
      return unique([
        javaFile(name, `public class ${name} {\n    private ${base} state = new ${classes[0]}();\n\n    public ${base} state() {\n        return this.state;\n    }\n\n    public void transitionTo(${base} next) {\n        this.state = next;\n    }\n\n${inner.map(a => `    public ${a.head} {\n        ${a.returns === 'void' ? '' : 'return '}this.state.${a.forward};\n    }`).join('\n\n')}\n}\n`),
        javaFile(base, `public abstract class ${base} {\n${inner.map(a => `    public ${a.inState} {\n        throw new IllegalStateException("${a.name} is not allowed in " + getClass().getSimpleName());\n    }`).join('\n\n')}\n}\n`),
        ...classes.map(c => javaFile(c, `public class ${c} extends ${base} {\n    ${hint}\n}\n`))
      ]);
    }
    return unique([
      csharpFile(name, `public class ${name}\n{\n    public ${base} State { get; private set; } = new ${classes[0]}();\n\n    public void TransitionTo(${base} next) => State = next;\n\n${inner.map(a => `    public ${a.head} => State.${a.forward};`).join('\n')}\n}\n`),
      csharpFile(base, `public abstract class ${base}\n{\n${inner.map(a => `    public virtual ${a.inState} =>\n        throw new InvalidOperationException($"${a.name} is not allowed in {GetType().Name}");`).join('\n\n')}\n}\n`),
      ...classes.map(c => csharpFile(c, `public sealed class ${c} : ${base}\n{\n    ${hint}\n}\n`))
    ]);
  }
};

export const command = {
  fields: [['name', 'text', 'EditorCommand'], ['options', 'area', 'AddText, DeleteText']],
  generate(language, values) {
    const name = typeName(values.name, language);
    const options = choices(values.options, language);
    const history = `${name.replace(/(?<=.)Command$/, '')}History`;
    if (language === 'java') {
      return unique([
        javaFile(name, `public interface ${name} {\n    void execute();\n\n    void undo();\n}\n`),
        ...options.map(o => javaFile(o + name, `public class ${o}${name} implements ${name} {\n    @Override\n    public void execute() {\n        throw new UnsupportedOperationException();\n    }\n\n    @Override\n    public void undo() {\n        throw new UnsupportedOperationException();\n    }\n}\n`)),
        javaFile(history, `import java.util.ArrayDeque;\nimport java.util.Deque;\n\npublic class ${history} {\n    private final Deque<${name}> done = new ArrayDeque<>();\n\n    public void run(${name} command) {\n        command.execute();\n        this.done.push(command);\n    }\n\n    /** Returns false when there is nothing to undo. */\n    public boolean undo() {\n        if (this.done.isEmpty()) {\n            return false;\n        }\n        this.done.pop().undo();\n        return true;\n    }\n}\n`)
      ]);
    }
    return unique([
      csharpFile(`I${name}`, `public interface I${name}\n{\n    void Execute();\n    void Undo();\n}\n`),
      ...options.map(o => csharpFile(o + name, `public sealed class ${o}${name} : I${name}\n{\n    public void Execute() => throw new NotImplementedException();\n    public void Undo() => throw new NotImplementedException();\n}\n`)),
      csharpFile(history, `public class ${history}\n{\n    private readonly Stack<I${name}> _done = new();\n\n    public void Run(I${name} command)\n    {\n        command.Execute();\n        _done.Push(command);\n    }\n\n    /// <summary>Returns false when there is nothing to undo.</summary>\n    public bool Undo()\n    {\n        if (!_done.TryPop(out var command)) return false;\n        command.Undo();\n        return true;\n    }\n}\n`)
    ]);
  }
};

export const pipeline = {
  fields: [['name', 'text', 'Text'], ['input', 'text', 'string'], ['options', 'area', 'Trim, Validate, Shout']],
  generate(language, values) {
    const name = typeName(values.name, language);
    const options = choices(values.options, language);
    const type = elementType(values.input, language);
    if (!type) throw new InputError('empty');
    const step = `${name}Step`, line = `${name}Pipeline`, builder = `${line}Builder`;
    if ([step, line, builder, ...options.map(o => o + step)].includes(type)) throw new InputError('duplicate', type);
    if (language === 'java') {
      return unique([
        javaFile(step, `public interface ${step} {\n    ${type} run(${type} input);\n}\n`),
        ...options.map(o => javaFile(o + step, `public class ${o}${step} implements ${step} {\n    @Override\n    public ${type} run(${type} input) {\n        return input; // TODO: ${o}\n    }\n}\n`)),
        javaFile(line, `import java.util.List;\n\npublic class ${line} {\n    private final List<${step}> steps;\n\n    public ${line}(List<${step}> steps) {\n        this.steps = List.copyOf(steps);\n    }\n\n    public ${type} run(${type} input) {\n        for (var step : this.steps) {\n            input = step.run(input);\n        }\n        return input;\n    }\n}\n`),
        javaFile(builder, `import java.util.ArrayList;\nimport java.util.List;\n\npublic class ${builder} {\n    private final List<${step}> steps = new ArrayList<>();\n\n    public ${builder} use(${step} step) {\n        this.steps.add(step);\n        return this;\n    }\n\n    public ${line} build() {\n        return new ${line}(this.steps);\n    }\n}\n`)
      ]);
    }
    return unique([
      csharpFile(`I${step}`, `public interface I${step}\n{\n    ${type} Run(${type} input);\n}\n`),
      ...options.map(o => csharpFile(o + step, `public sealed class ${o}${step} : I${step}\n{\n    public ${type} Run(${type} input) => input; // TODO: ${o}\n}\n`)),
      csharpFile(line, `public class ${line}\n{\n    private readonly I${step}[] _steps;\n\n    internal ${line}(IEnumerable<I${step}> steps) => _steps = steps.ToArray();\n\n    public ${type} Run(${type} input) => _steps.Aggregate(input, (value, step) => step.Run(value));\n}\n`),
      csharpFile(builder, `public class ${builder}\n{\n    private readonly List<I${step}> _steps = new();\n\n    public ${builder} Use(I${step} step)\n    {\n        _steps.Add(step);\n        return this;\n    }\n\n    public ${line} Build() => new(_steps);\n}\n`)
    ]);
  }
};
