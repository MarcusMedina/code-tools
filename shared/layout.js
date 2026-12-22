// Sorts generated files into folders and gives each file the namespace or package of its folder.
const ENTRY = ['Program', 'Example'];
const SUFFIXES = [['Builder', 'Builders'], ['Factory', 'Factories'], ['Client', 'Clients'], ['Repository', 'Repositories'], ['Store', 'Repositories']];
const MODEL_NAMES = ['Order', 'Customer'];
const MODEL_ENTRIES = ['entity', 'value-object', 'result', 'observer'];
const FALLBACK = { algorithms: 'Algorithms', structures: 'Collections', objects: 'Models' };

const typeName = file => file.replace(/\.(cs|java)$/, '');
const mentions = (code, name) => new RegExp(`(?<![\\w.])${name}(?!\\w)`).test(code);
const plural = name => /[^aeiou]y$/.test(name) ? `${name.slice(0, -1)}ies` : /(s|x|ch|sh)$/.test(name) ? `${name}es` : `${name}s`;
const declares = (code, kind, name) => new RegExp(`\\b${kind}\\s+${name}(?!\\w)`).test(code);

/** The abstract class or interface among the files that this type extends or implements. */
function parentOf(file, files) {
  const head = file.code.split('\n').find(line => declares(line, 'class', typeName(file.file))) ?? '';
  const clause = head.split(/\s:\s|\bextends\b|\bimplements\b/).slice(1).join(' ');
  return files.map(f => ({ name: typeName(f.file), code: f.code }))
    .find(p => mentions(clause, p.name) && (declares(p.code, 'interface', p.name) || declares(p.code, 'abstract class', p.name)));
}

function folderOf(file, files, { category, id }) {
  const name = typeName(file.file), { code } = file;
  if (ENTRY.includes(name)) return '';
  if (declares(code, 'interface', name)) return 'Interfaces';
  const suffix = SUFFIXES.find(([end]) => name.endsWith(end) && !declares(code, 'abstract class', name));
  if (suffix) return suffix[1];
  if (declares(code, 'record', name) || declares(code, 'enum', name) || MODEL_NAMES.includes(name) || MODEL_ENTRIES.includes(id)) return 'Models';
  if (category === 'objects') return 'Models';
  const family = declares(code, 'abstract class', name) ? name : parentOf(file, files)?.name;
  if (family) return plural(family.replace(/^I(?=[A-Z])/, ''));
  return FALLBACK[category] ?? 'Services';
}

/** Splits a source file into its imports and everything else, without the old namespace or package. */
function parts(code, language) {
  const isImport = language === 'java' ? /^import [\w.*]+;$/ : /^using [\w.]+;$/;
  const lines = code.split('\n');
  const imports = lines.filter(l => isImport.test(l));
  const body = lines.filter(l => !isImport.test(l) && !/^(namespace|package) [\w.]+;$/.test(l));
  return { imports, body: body.join('\n').replace(/^\n+/, '').replace(/\n{3,}/g, '\n\n') };
}

export const isProjectName = name => /^[A-Za-z_]\w*(\.[A-Za-z_]\w*)*$/.test(name);

/** Returns the files as { file: 'Folder/Name.ext', code } with matching namespaces and imports. */
export function layout(files, { language, project, category, id }) {
  const placed = files.map(f => ({ ...f, name: typeName(f.file), folder: folderOf(f, files, { category, id }) }));
  const root = language === 'java' ? project.toLowerCase() : project;
  const space = folder => !folder ? root : `${root}.${language === 'java' ? folder.toLowerCase() : folder}`;
  return placed.map(f => {
    const { imports, body } = parts(f.code, language);
    const others = placed.filter(o => o.folder !== f.folder && !ENTRY.includes(o.name) && mentions(body, o.name));
    const added = others.map(o => language === 'java' ? `import ${space(o.folder)}.${o.name};` : `using ${space(o.folder)};`);
    const all = [...new Set([...imports, ...added])].sort();
    const declaration = language === 'java' ? `package ${space(f.folder)};` : ENTRY.includes(f.name) ? '' : `namespace ${space(f.folder)};`;
    const blocks = language === 'java' ? [declaration, all.join('\n')] : [all.join('\n'), declaration];
    const code = [...blocks.filter(Boolean), body].join('\n\n');
    return { file: f.folder ? `${f.folder}/${f.file}` : f.file, code };
  });
}

/** Java needs the folders to follow the package, so the project name becomes the top folder. */
export const zipPaths = (files, language, project) => files.map(f => {
  if (language !== 'java') return { ...f, file: `${project}/${f.file}` };
  const slash = f.file.lastIndexOf('/') + 1;
  return { ...f, file: `${project.toLowerCase().replaceAll('.', '/')}/${f.file.slice(0, slash).toLowerCase()}${f.file.slice(slash)}` };
});
