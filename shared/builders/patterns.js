import { identifier, InputError, pascal, typeName, choices, signatures, csharpFile, javaFile, unique, selector, family, parts, elementType } from './common.js';

export const factory = {
  fields: [['name', 'text', 'Notifier'], ['options', 'area', 'Email, Sms, Push'], ['methods', 'area', 'string Send(string message)'], ['key', 'key', 'enum']],
  generate(language, values) {
    const { name, options, methods } = parts(language, values);
    return unique([...family(language, name, options, methods), ...selector(language, values.key, name, `${name}Factory`, options)]);
  }
};

export const strategy = {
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

export const chain = {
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

