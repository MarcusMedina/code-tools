import { layout, zipPaths } from '../shared/layout.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { builders, defaults } from '../shared/builders.js';

const run = (id, language, change = {}) => builders[id].generate(language, { ...defaults(id), ...change });
const names = files => files.map(f => f.file);

test('factory writes the interface, one class per alternative and the switch', () => {
  assert.deepEqual(names(run('factory', 'csharp')), ['INotifier.cs', 'EmailNotifier.cs', 'SmsNotifier.cs', 'PushNotifier.cs', 'NotifierKind.cs', 'NotifierFactory.cs']);
  assert.match(run('factory', 'java', { key: 'string' }).at(-1).code, /case "sms" -> new SmsNotifier\(\);/);
});

test('strategy only writes a switch when asked', () => {
  assert.ok(!names(run('strategy', 'csharp')).includes('ShippingStrategySelector.cs'));
  assert.ok(names(run('strategy', 'csharp', { key: 'enum' })).includes('ShippingStrategySelector.cs'));
});

test('bad input is reported', () => {
  assert.throws(() => run('factory', 'csharp', { options: 'A, a' }), { message: 'duplicate' });
  assert.throws(() => run('factory', 'csharp', { options: '  ' }), { message: 'empty' });
  assert.throws(() => run('factory', 'java', { name: 'x"; //' }), { message: 'name' });
  assert.throws(() => run('chain-of-responsibility', 'csharp', { methods: 'void A()\nvoid B()' }), { message: 'one' });
  assert.throws(() => run('linked-list', 'csharp', { element: 'int[]{' }), { message: 'type' });
});

test('connectors never contain a key, and reject odd model names', () => {
  const code = run('openai', 'csharp').map(f => f.code).join('');
  assert.match(code, /GetEnvironmentVariable\("OPENAI_API_KEY"\)/);
  assert.match(run('ollama', 'java').at(-1).code, /"http:\/\/localhost:11434\/v1", null, "llama3\.2"/);
  assert.throws(() => run('openai', 'csharp', { model: 'x"); //' }), { message: 'name' });
});

test('API clients keep tokens out of the code and address the right host', () => {
  assert.match(run('tmdb', 'csharp').at(-1).code, /GetEnvironmentVariable\("TMDB_ACCESS_TOKEN"\)/);
  assert.match(run('cat-facts', 'java').at(-1).code, /"https:\/\/catfact\.ninja"/);
});

test('architecture files are relative paths named after the solution', () => {
  for (const id of ['layered', 'clean-architecture', 'vertical-slice', 'modular-monolith', 'microservices']) {
    for (const language of ['csharp', 'java']) {
      for (const { file } of run(id, language, { name: 'Library' })) assert.match(file, /^(STRUCTURE\.txt|(src\/Library|library\/)[\w./]*)$/);
    }
  }
});

test('zip folders: interfaces, builders and families get their own namespace', () => {
  const files = layout(run('factory', 'csharp'), { language: 'csharp', project: 'Demo', category: 'patterns' });
  const factory = files.find(f => f.file === 'Factories/NotifierFactory.cs');
  assert.match(factory.code, /using Demo\.Interfaces;[\s\S]*namespace Demo\.Factories;/);
  assert.ok(files.some(f => f.file === 'Notifiers/EmailNotifier.cs'));
  assert.deepEqual(zipPaths([{ file: 'Interfaces/A.java' }], 'java', 'My.App'), [{ file: 'my/app/interfaces/A.java' }]);
});
