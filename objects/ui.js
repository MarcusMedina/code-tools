import { initPage, $ } from '../shared/app.js';
import { generate } from './logic.js';
import { templates } from './templates.js';
import { fileCard, downloadZip } from '../shared/cards.js';
import { layout, zipPaths } from '../shared/layout.js';

const strings = {
  en: { home: 'Code tools', template: 'Template', custom: 'Choose…', person: 'Person', customer: 'Customer', address: 'Address', car: 'Car model', document: 'Document', product: 'Product', order: 'Order', invoice: 'Invoice', book: 'Book', student: 'Student', id: 'Id property', none: 'None', mongo: 'MongoDB ObjectId', title: 'Objects', lead: 'C# and Java classes from ready-made objects or your own: constructor, comparison, builder, MongoDB id.', language: 'Language', className: 'Class name (generics allowed: Box<T>)', namespace: 'Namespace / package', properties: 'Properties, one per line: type name', methods: 'Methods, one per line: type name(type arg, …)', compareBy: 'Compare by property (optional)', constructor: 'Constructor', builder: 'Builder', interface: 'Interface', abstract: 'Abstract base class', equatable: 'Equality (IEquatable / equals)', cloneable: 'Cloneable (shallow copy)', disposable: 'IDisposable / AutoCloseable', tostring: 'ToString', parts: 'Include', download: 'Download', zip: 'Download all (zip)', note: 'Java uses Lombok. Types are written as you enter them, and the compared type must be comparable.', err_name: 'Not a valid name:', err_type: 'Not a valid type:', err_line: 'Cannot read the line:', err_duplicate: 'Name collides with another property or the class:', err_compare: 'No property is called:' },
  sv: { home: 'Code tools', template: 'Mall', custom: 'Välj…', person: 'Person', customer: 'Kund', address: 'Adress', car: 'Bilmodell', document: 'Dokument', product: 'Produkt', order: 'Order', invoice: 'Faktura', book: 'Bok', student: 'Student', id: 'Id-property', none: 'Ingen', mongo: 'MongoDB ObjectId', title: 'Objekt', lead: 'C#- och Java-klasser från färdiga objekt eller egna: konstruktor, jämförelse, builder, MongoDB-id.', language: 'Språk', className: 'Klassnamn (generiska går bra: Box<T>)', namespace: 'Namespace / paket', properties: 'Properties, en per rad: typ namn', methods: 'Metoder, en per rad: typ namn(typ arg, …)', compareBy: 'Jämför på property (valfritt)', constructor: 'Konstruktor', builder: 'Builder', interface: 'Interface', abstract: 'Abstrakt basklass', equatable: 'Likhet (IEquatable / equals)', cloneable: 'Klonbar (grund kopia)', disposable: 'IDisposable / AutoCloseable', tostring: 'ToString', parts: 'Ta med', download: 'Ladda ner', zip: 'Ladda ner allt (zip)', note: 'Java använder Lombok. Typerna skrivs ut som du anger dem, och den jämförda typen måste vara jämförbar.', err_name: 'Ogiltigt namn:', err_type: 'Ogiltig typ:', err_line: 'Kan inte tolka raden:', err_duplicate: 'Namnet krockar med en annan property eller klassen:', err_compare: 'Ingen property heter:' }
};
const { t } = initPage(strings, render);
let current = [];
let packed = null;

function render() {
  const options = Object.fromEntries(['className', 'namespace', 'properties', 'methods', 'compareBy', 'id'].map(id => [id, $(id).value]));
  for (const id of ['constructor', 'builder', 'interface', 'abstract', 'equatable', 'cloneable', 'disposable', 'tostring']) options[id] = $(id).checked;
  $('error').textContent = '';
  try { current = generate($('language').value, options); }
  catch (e) { current = []; $('error').textContent = `${t(`err_${e.message}`)} ${e.detail ?? ''}`; }
  const project = options.namespace.trim() || 'Demo';
  const language = $('language').value;
  const shown = current.length ? layout(current, { language, project, category: 'objects' }) : [];
  packed = shown.length ? { name: project, files: zipPaths(shown, language, project) } : null;
  $('zip').disabled = !packed;
  $('output').replaceChildren(...shown.map(file => fileCard(file, t)));
}

$('zip').addEventListener('click', () => packed && downloadZip(packed.name, packed.files));

$('template').addEventListener('input', () => {
  const template = templates[$('template').value];
  if (!template) return;
  for (const [field, value] of Object.entries(template)) $(field).value = value;
  render();
});
