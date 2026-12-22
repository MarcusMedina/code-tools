// Compiles and runs every library template, both as written and renamed, then compiles generator output.
// Needs .NET 8+, JDK 17+, LOMBOK=<jar>, BSON=<jar> and JACKSON=<jars, colon separated>. STUBS=1 replaces the MongoDB types for offline use.
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rename } from '../library/rename.js';
import { generate } from '../objects/logic.js';
import { templates } from '../objects/templates.js';
import { builders, defaults } from '../shared/builders.js';
import { architecture } from '../shared/builders/architecture.js';
import { verifyArchitecture } from './verify-architecture.mjs';
import { verifyLayout } from './verify-layout.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const work = mkdtempSync(join(tmpdir(), 'verify-'));
const { LOMBOK, BSON, JACKSON, STUBS } = process.env;
if (!LOMBOK || (!BSON && !STUBS) || !JACKSON) throw new Error('Set LOMBOK, JACKSON, and BSON or STUBS=1.');

const run = (command, args, cwd) => {
  try { execFileSync(command, args, { cwd, stdio: 'pipe' }); }
  catch (e) { throw new Error(`${command} failed in ${cwd}\n${e.stdout}\n${e.stderr}`); }
};
const write = (dir, name, text) => { const path = join(dir, name); mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, text); };
const javaFiles = dir => readdirSync(dir, { recursive: true }).filter(f => f.endsWith('.java')).map(f => join(dir, f));
const project = (dir, packages = '') => {
  write(dir, 'c.csproj', `<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup><OutputType>Exe</OutputType><TargetFramework>net8.0</TargetFramework><Nullable>enable</Nullable><ImplicitUsings>enable</ImplicitUsings><TreatWarningsAsErrors>true</TreatWarningsAsErrors><NoWarn>CS8321</NoWarn></PropertyGroup>${packages}</Project>`);
  if (STUBS) write(dir, 'nuget.config', '<configuration><packageSources><clear /></packageSources></configuration>');
};
const javac = (dir, out) => run('javac', ['-cp', [LOMBOK, BSON, JACKSON].filter(Boolean).join(':'), '-processor', 'lombok.launch.AnnotationProcessorHider$AnnotationProcessor', '-d', out, ...javaFiles(dir)], dir);

const HELPERS = `static void Check(bool ok) { if (!ok) throw new Exception("check failed"); }
static void Throws<T>(Action action) where T : Exception { try { action(); } catch (T) { return; } throw new Exception("expected " + typeof(T).Name); }
`;
const NEW_NAMES = ['Invoice', 'Parcel'];

for (const entry of JSON.parse(readFileSync(join(root, 'library/index.json'), 'utf8'))) {
  if (entry.generator) continue;
  const variants = entry.rename.length ? [false, true] : [false];
  for (const renamed of variants) {
    const apply = text => renamed ? entry.rename.reduce((out, from, i) => rename(out, from, NEW_NAMES[i]), text) : text;
    const source = language => entry.files[language].map(file => [apply(file), apply(readFileSync(join(root, 'library', entry.category, entry.id, language, file), 'utf8'))]);
    const label = `${entry.id}${renamed ? ' (renamed)' : ''}`;

    const cs = join(work, `cs-${entry.id}-${renamed}`);
    project(cs);
    for (const [name, code] of source('csharp')) write(cs, name, code);
    // Helpers go first: top-level statements must precede any type the test declares.
    write(cs, 'Program.cs', HELPERS + apply(readFileSync(join(root, `tests/csharp/${entry.id}.cs`), 'utf8')));
    run('dotnet', ['run'], cs);

    const java = join(work, `java-${entry.id}-${renamed}`);
    for (const [name, code] of source('java')) write(java, name, code);
    write(java, 'Test.java', apply(readFileSync(join(root, `tests/java/${entry.id}/Test.java`), 'utf8')));
    javac(java, join(java, 'out'));
    run('java', ['-cp', [join(java, 'out'), BSON].filter(Boolean).join(':'), 'Test'], java);
    console.log('ok', label);
  }
}

// Pattern generators: behaviour with the default values, then variants that only have to compile.
const VARIANTS = {
  factory: [{ key: 'string' }, { name: 'IShape', options: 'Circle', methods: 'void Draw()\nint Sides(int lock)' }],
  strategy: [{ key: 'enum' }, { key: 'string', name: 'Discount', methods: 'void Apply(DateTime day)' }],
  'chain-of-responsibility': [{ options: 'Only' }, { methods: 'void Handle(string new, int next)' }],
  state: [{ name: 'Door', options: 'Closed', methods: 'string Open(int lock)\nvoid Close()' }],
  command: [{ name: 'Task', options: 'Save' }],
  pipeline: [{ input: 'int' }, { name: 'Invoice', input: 'decimal', options: 'Tax' }],
  stack: [{ element: 'int' }, { element: 'string', name: 'Stack' }],
  queue: [{ element: 'int' }, { element: 'string', name: 'Queue' }],
  'linked-list': [{ doubly: true }, { element: 'int' }, { element: 'string', doubly: true }]
};
await verifyArchitecture({ work, run, write, javac });
verifyLayout({ root, work, run, write, javac, project });

for (const id of Object.keys(builders).filter(id => !architecture[id])) {
  const test = join(root, `tests/csharp/${id}.cs`);
  for (const [i, change] of [{}, ...(VARIANTS[id] ?? [])].entries()) {
    const options = { ...defaults(id), ...change };
    const cs = join(work, `cs-${id}-${i}`), java = join(work, `java-${id}-${i}`);
    const behaviour = i === 0 && existsSync(test);
    project(cs);
    for (const f of builders[id].generate('csharp', options)) write(cs, f.file, f.code);
    for (const f of builders[id].generate('java', options)) write(java, f.file, f.code);
    if (behaviour) {
      write(cs, 'Program.cs', HELPERS + readFileSync(test, 'utf8'));
      run('dotnet', ['run'], cs);
      write(java, 'Test.java', readFileSync(join(root, `tests/java/${id}/Test.java`), 'utf8'));
    } else {
      // Without a test the generated example program is compiled as it is.
      if (!existsSync(join(cs, 'Program.cs'))) write(cs, 'Program.cs', 'Console.WriteLine("ok");\n');
      run('dotnet', ['build'], cs);
    }
    javac(java, join(java, 'out'));
    if (behaviour) run('java', ['-cp', [join(java, 'out'), JACKSON].join(':'), 'Test'], java);
  }
  console.log('ok', id);
}

// Generator: every template and id type, with a spread of option combinations.
const genCs = join(work, 'generator-cs'), genJava = join(work, 'generator-java');
let n = 0;
for (const template of Object.values(templates))
  for (const id of ['none', 'int', 'guid', 'mongo'])
    for (const mask of [0, 1, 2, 3, 4, 8, 12, 13, 15, 31]) {
      const [iface, abstract, builder, constructor, extras] = [0, 1, 2, 3, 4].map(b => Boolean(mask & (1 << b)));
      const options = { ...template, id, namespace: `demo.m${n}`, interface: iface, abstract, builder, constructor, equatable: extras, cloneable: extras, disposable: extras, tostring: extras };
      for (const f of generate('csharp', options)) write(join(genCs, `m${n}`), f.file, f.code);
      for (const f of generate('java', options)) write(join(genJava, `m${n}`), f.file, f.code);
      n++;
    }

project(genCs, STUBS ? '' : '<ItemGroup><PackageReference Include="MongoDB.Bson" Version="3.*" /></ItemGroup>');
write(genCs, 'Program.cs', 'Console.WriteLine("ok");\n');
if (STUBS) {
  write(genCs, 'Stubs.cs', `namespace MongoDB.Bson { public enum BsonType { ObjectId } public struct ObjectId { public static ObjectId GenerateNewId() => default; public override string ToString() => ""; } }
namespace MongoDB.Bson.Serialization.Attributes { public class BsonIdAttribute : System.Attribute { } public class BsonRepresentationAttribute : System.Attribute { public BsonRepresentationAttribute(MongoDB.Bson.BsonType type) { } } }
`);
  write(join(genJava, 'stub'), 'ObjectId.java', 'package org.bson.types; public class ObjectId implements Comparable<ObjectId> { public int compareTo(ObjectId o) { return 0; } }\n');
  write(join(genJava, 'stub'), 'BsonId.java', 'package org.bson.codecs.pojo.annotations; public @interface BsonId {}\n');
}
run('dotnet', ['build'], genCs);
javac(genJava, join(work, 'generator-classes'));
console.log(`ok generator, ${n} combinations`);
