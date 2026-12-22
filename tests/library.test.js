import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { buildIndex } from '../scripts/build-index.mjs';
import { rename, isName } from '../library/rename.js';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('index.json is up to date and every listed file exists', () => {
  assert.equal(read('library/index.json'), buildIndex(), 'run: node scripts/build-index.mjs');
  for (const e of JSON.parse(read('library/index.json')))
    for (const [language, files] of Object.entries(e.files ?? {}))
      for (const file of files) assert.ok(existsSync(new URL(`../library/${e.category}/${e.id}/${language}/${file}`, import.meta.url)), file);
});

test('rename handles compounds, camelCase and plurals only', () => {
  assert.equal(rename('InMemoryOrderRepository order orders Ordering border IOrderRepository', 'Order', 'Invoice'),
    'InMemoryInvoiceRepository invoice invoices Ordering border IInvoiceRepository');
  assert.equal(rename('Order', 'Order', 'bad name'), 'Order');
  assert.equal(isName('a'), false);
});
