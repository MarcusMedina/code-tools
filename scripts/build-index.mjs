// Collects every library/<category>/<id>/meta.json into library/index.json.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const library = fileURLToPath(new URL('../library/', import.meta.url));
const CATEGORIES = ['structures', 'patterns', 'algorithms', 'connectors', 'apis', 'architecture'];

export function buildIndex() {
  const entries = CATEGORIES.flatMap(category => readdirSync(library + category).sort()
    .map(id => JSON.parse(readFileSync(`${library}${category}/${id}/meta.json`, 'utf8')))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0)));
  return JSON.stringify(entries, null, 2) + '\n';
}

if (process.argv[1] === fileURLToPath(import.meta.url)) writeFileSync(library + 'index.json', buildIndex());
