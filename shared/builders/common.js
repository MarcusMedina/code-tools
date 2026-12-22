// Shared helpers for the generators in this folder.
import { identifier, method, javaType, InputError, RESERVED, IMPORTS } from '../../objects/logic.js';

export { identifier, InputError, javaType };

export const pascal = s => s[0].toUpperCase() + s.slice(1);
export const camel = s => s[0].toLowerCase() + s.slice(1);
const OBJECT_METHODS = ['tostring', 'equals', 'gethashcode', 'hashcode', 'gettype', 'getclass', 'clone', 'finalize', 'wait', 'notify', 'notifyall'];
export const rows = text => text.split('\n').map(l => l.trim().replace(/;$/, '')).filter(Boolean);

// "INotifier" and "Notifier" mean the same; C# adds the I back.
export const typeName = (text, lang) => identifier(pascal(identifier(text.trim(), lang).replace(/^I(?=[A-Z])/, '')), lang);

export function choices(text, lang) {
  const list = text.split(/[\n,]/).map(s => s.trim()).filter(Boolean).map(s => pascal(identifier(s, lang, true)));
  if (!list.length) throw new InputError('empty');
  const seen = new Set();
  for (const item of list) {
    if (seen.has(item.toLowerCase())) throw new InputError('duplicate', item);
    seen.add(item.toLowerCase());
  }
  return list;
}

export function signatures(text, lang, taken) {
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

export function csharpFile(name, body) {
  return { file: `${name}.cs`, code: body };
}

export function javaFile(name, body) {
  const imports = Object.entries(IMPORTS).filter(([type]) => new RegExp(`(?<![\\w.])${type}(?!\\w)`).test(body)).map(([, path]) => `import ${path};`);
  return { file: `${name}.java`, code: imports.length ? `${imports.sort().join('\n')}\n\n${body}` : body };
}

export function unique(files) {
  const seen = new Set();
  for (const { file } of files) {
    if (seen.has(file.toLowerCase())) throw new InputError('duplicate', file);
    seen.add(file.toLowerCase());
  }
  return files;
}

// The switch from a key to an instance, shared by factory and strategy.
export function selector(lang, key, name, factory, options) {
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

export function family(lang, name, options, methods) {
  const java = lang === 'java';
  const contract = java
    ? javaFile(name, `public interface ${name} {\n${methods.map(m => `    ${m.head};`).join('\n')}\n}\n`)
    : csharpFile(`I${name}`, `public interface I${name}\n{\n${methods.map(m => `    ${m.head};`).join('\n')}\n}\n`);
  const classes = options.map(o => java
    ? javaFile(`${o}${name}`, `public class ${o}${name} implements ${name} {\n${methods.map(m => `    @Override\n    public ${m.head} {\n        throw new UnsupportedOperationException();\n    }`).join('\n\n')}\n}\n`)
    : csharpFile(`${o}${name}`, `public sealed class ${o}${name} : I${name}\n{\n${methods.map(m => `    public ${m.head} => throw new NotImplementedException();`).join('\n')}\n}\n`));
  return [contract, ...classes];
}

export function parts(language, values) {
  const name = typeName(values.name, language);
  const options = choices(values.options, language);
  const methods = signatures(values.methods, language, [name, `I${name}`, ...options.map(o => o + name)]);
  return { name, options, methods };
}

const BOXED = { int: 'Integer', long: 'Long', double: 'Double', float: 'Float', boolean: 'Boolean', char: 'Character' };

/** The element type as written in the target language; empty means "stay generic". */
export function elementType(text, lang) {
  const wanted = text.trim();
  if (!wanted) return '';
  if (!/^[A-Za-z_][\w.]*$/.test(wanted)) throw new InputError('type', wanted);
  if (lang !== 'java') return wanted;
  const type = javaType(wanted);
  return BOXED[type] ?? type;
}
