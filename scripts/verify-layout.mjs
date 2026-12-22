// Builds every template after it has been sorted into folders, then checks the zip file itself.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { builders } from '../shared/builders.js';
import { generate } from '../objects/logic.js';
import { templates } from '../objects/templates.js';
import { layout, zipPaths } from '../shared/layout.js';
import { zip } from '../shared/zip.js';

const EVERYTHING = { constructor: true, builder: true, interface: true, abstract: true, equatable: true, cloneable: true, disposable: true, tostring: true };

/** Every entry as { label, category, id, files(language) }. */
function cases(root) {
  const index = JSON.parse(readFileSync(join(root, 'library/index.json'), 'utf8'));
  const library = index.filter(e => e.category !== 'architecture').map(e => ({
    label: e.id, category: e.category, id: e.id,
    files: language => {
      const builder = builders[e.id];
      if (builder) return builder.generate(language, Object.fromEntries(builder.fields.map(([name, , value]) => [name, value])));
      return e.files[language].map(file => ({ file, code: readFileSync(join(root, 'library', e.category, e.id, language, file), 'utf8') }));
    }
  }));
  const objects = Object.entries(templates).map(([name, template], i) => ({
    label: `object-${name}`, category: 'objects',
    files: language => generate(language, { namespace: '', methods: 'void Save()', ...template, ...(i % 2 ? { ...EVERYTHING, id: 'guid' } : { constructor: true, builder: true }) })
  }));
  return [...library, ...objects];
}

export function verifyLayout({ root, work, run, write, javac, project }) {
  for (const { label, category, id, files } of cases(root)) {
    for (const language of ['csharp', 'java']) {
      const shown = layout(files(language), { language, project: 'Demo', category, id });
      const dir = join(work, `layout-${language}-${label}`);
      const packed = zipPaths(shown, language, 'Demo');
      write(dir, 'all.zip', zip(packed));
      execFileSync('unzip', ['-q', 'all.zip', '-d', 'unpacked'], { cwd: dir });
      for (const f of packed) {
        if (readFileSync(join(dir, 'unpacked', f.file), 'utf8') !== f.code) throw new Error(`${label}: ${f.file} changed in the zip`);
      }
      if (language === 'java') {
        javac(join(dir, 'unpacked'), join(dir, 'out'));
      } else {
        const cs = join(dir, 'unpacked', 'Demo');
        project(cs);
        if (!shown.some(f => f.file === 'Program.cs')) write(cs, 'Program.cs', 'Console.WriteLine("ok");\n');
        run('dotnet', ['build'], cs);
      }
    }
    console.log('ok layout', label);
  }
}
