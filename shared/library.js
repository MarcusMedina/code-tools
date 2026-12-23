import { initPage, $ } from './app.js';
import { fileCard, downloadZip } from './cards.js';
import { layout, zipPaths, isProjectName } from './layout.js';
import { builders, defaults } from './builders.js';
import { rename, isName } from '../library/rename.js';

const category = document.body.dataset.category;
const pages = {
  structures: { en: ['Structures', 'Building blocks for a domain model and its data access.'], sv: ['Strukturer', 'Byggstenar för domänmodellen och dataåtkomsten.'] },
  patterns: { en: ['Design patterns', 'Classic patterns, each starting with the problem it solves.'], sv: ['Designmönster', 'Klassiska mönster, vart och ett börjar med problemet det löser.'] },
  connectors: { en: ['Connectors', 'Chat clients for cloud and local models. Keys stay in environment variables.'], sv: ['Connectors', 'Chattklienter för modeller i molnet och lokalt. Nycklar ligger i miljövariabler.'] },
  apis: { en: ['APIs', 'Small typed clients for free public APIs. Read the terms before you publish.'], sv: ['API:er', 'Små typade klienter för fria publika API:er. Läs villkoren innan du publicerar.'] },
  architecture: { en: ['Architecture', 'The same use case, placing an order, laid out in different ways.'], sv: ['Arkitektur', 'Samma användningsfall, att lägga en order, upplagt på olika sätt.'] },
  algorithms: { en: ['Algorithms', 'Common algorithms, with when not to write them yourself.'], sv: ['Algoritmer', 'Vanliga algoritmer, och när du inte ska skriva dem själv.'] }
};
const common = {
  en: { home: 'Code tools', template: 'Template', language: 'Language', problem: 'The problem', avoid: 'When not to use it', rename: 'Rename', badname: 'Use PascalCase letters and digits.', download: 'Download', zip: 'Download all (zip)', project: 'Project name', failed_load: 'Could not load the template.', name: 'Interface or class name', options: 'Alternatives, comma or line separated', methods: 'Methods: type name(type arg, …)', key: 'Switch on', none: 'No switch', element: 'Element type (empty = generic T)', input: 'Type that flows through', doubly: 'Doubly linked', model: 'Model', key_link: 'Get an API key →', docs_link: 'Read the documentation →', install_link: 'Get the program →', guide_link: 'How to create the key →', env: 'Then set the environment variable', referral: '(referral link: the author gets something if you sign up)', err_name: 'Not a valid name:', err_type: 'Not a valid type:', err_line: 'Cannot read the line:', err_duplicate: 'Name is used twice:', err_empty: 'Fill in at least one.', err_one: 'A chain takes exactly one method.', note: 'C# assumes .NET 8 or later with ImplicitUsings. Java assumes 17 or later; some templates use Lombok.' },
  sv: { home: 'Code tools', template: 'Mall', language: 'Språk', problem: 'Problemet', avoid: 'När du inte ska använda det', rename: 'Byt namn på', badname: 'Använd PascalCase med bokstäver och siffror.', download: 'Ladda ner', zip: 'Ladda ner allt (zip)', project: 'Projektnamn', failed_load: 'Mallen kunde inte laddas.', name: 'Interface- eller klassnamn', options: 'Alternativ, med komma eller radbryt', methods: 'Metoder: typ namn(typ arg, …)', key: 'Switcha på', none: 'Ingen switch', element: 'Elementtyp (tomt = generiskt T)', input: 'Typ som går genom stegen', doubly: 'Dubbellänkad', model: 'Modell', key_link: 'Skaffa en API-nyckel →', docs_link: 'Läs dokumentationen →', install_link: 'Hämta programmet →', guide_link: 'Så skapar du nyckeln →', env: 'Sätt sedan miljövariabeln', referral: '(referrallänk: upphovsmannen får något om du registrerar dig)', err_name: 'Ogiltigt namn:', err_type: 'Ogiltig typ:', err_line: 'Kan inte tolka raden:', err_duplicate: 'Namnet används två gånger:', err_empty: 'Fyll i minst en.', err_one: 'En kedja tar exakt en metod.', note: 'C# förutsätter .NET 8 eller senare med ImplicitUsings. Java förutsätter 17 eller senare; vissa mallar använder Lombok.' }
};
const strings = Object.fromEntries(['en', 'sv'].map(l => [l, { ...common[l], title: pages[category][l][0], lead: pages[category][l][1] }]));

let entries = [], files = [], names = {}, values = {}, packed = null, ticket = 0, broken = false;
const params = new URLSearchParams(location.search);
const { t, lang } = initPage(strings, render);
const current = () => entries.find(e => e.id === $('template').value);

function render() {
  const entry = current();
  if (!entry) { $('error').textContent = broken ? t('failed_load') : ''; return; }
  for (const option of $('template').options) option.textContent = entries.find(e => e.id === option.value).title[lang()];
  $('problem').textContent = entry.problem[lang()];
  $('avoid').textContent = entry.avoid[lang()];
  $('renames').replaceChildren(...(entry.generator ? builders[entry.id].fields.map(field) : entry.rename.map(from => {
    const label = document.createElement('label');
    label.textContent = `${t('rename')} ${from}`;
    const input = document.createElement('input');
    input.type = 'text';
    input.value = names[from] ?? from;
    input.autocomplete = 'off';
    input.addEventListener('input', () => { names[from] = input.value.trim(); renderFiles(); });
    label.append(input);
    return label;
  })));
  renderSetup(entry.setup, entry.terms?.[lang()]);
  renderFiles();
}

function renderSetup(setup, terms) {
  $('setup').hidden = !setup;
  if (!setup) return;
  const link = document.createElement('a');
  link.href = setup.url;
  link.rel = setup.referral ? 'noopener noreferrer sponsored' : 'noopener noreferrer';
  link.textContent = t(`${setup.kind}_link`);
  const parts = [link];
  if (setup.referral) parts.push(` ${t('referral')}`);
  if (setup.guide) {
    const guide = document.createElement('a');
    guide.href = setup.guide;
    guide.rel = 'noopener noreferrer';
    guide.textContent = t('guide_link');
    parts.push(document.createElement('br'), guide);
  }
  if (setup.env) {
    const code = document.createElement('code');
    code.textContent = setup.env;
    parts.push(document.createElement('br'), `${t('env')} `, code);
  }
  if (terms) parts.push(document.createElement('br'), terms);
  $('setup').replaceChildren(...parts);
}

function field([id, kind]) {
  const label = document.createElement('label');
  const select = kind === 'key' || kind === 'optionalKey';
  const input = document.createElement(select ? 'select' : kind === 'area' ? 'textarea' : 'input');
  if (select) input.append(...(kind === 'optionalKey' ? [new Option(t('none'), 'none')] : []), new Option('enum', 'enum'), new Option('string', 'string'));
  if (kind === 'text') input.type = 'text';
  if (kind === 'check') { input.type = 'checkbox'; input.checked = values[id]; } else input.value = values[id];
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.addEventListener('input', () => { values[id] = kind === 'check' ? input.checked : input.value; renderFiles(); });
  if (kind === 'check') { label.className = 'check'; label.append(input, t(id)); }
  else label.append(t(id), input);
  return label;
}

// Architecture templates already come with their own folders.
function show(plain, entry) {
  const project = $('project').value.trim() || 'Demo';
  const laidOut = entry.category === 'architecture';
  const valid = laidOut || isProjectName(project);
  if (!valid) $('error').textContent = t('badname');
  const options = { language: $('language').value, project, category: entry.category, id: entry.id };
  const shown = !valid ? [] : laidOut ? plain : layout(plain, options);
  const name = laidOut ? (values.name || entry.id) : project;
  packed = !shown.length ? null : { name, files: laidOut ? shown.map(f => ({ ...f, file: `${name}/${f.file}` })) : zipPaths(shown, options.language, project) };
  $('packing').hidden = laidOut;
  $('zip').disabled = !packed;
  $('output').replaceChildren(...shown.map(f => fileCard(f, t)));
}

function renderGenerated(entry) {
  let generated = [];
  $('error').textContent = '';
  try { generated = builders[entry.id].generate($('language').value, values); }
  catch (e) { $('error').textContent = `${t(`err_${e.message}`)} ${e.detail ?? ''}`; }
  show(generated, entry);
}

function renderFiles() {
  const entry = current();
  if (entry.generator) return renderGenerated(entry);
  const bad = Object.values(names).some(name => !isName(name));
  $('error').textContent = broken ? t('failed_load') : bad ? t('badname') : '';
  const apply = text => entry.rename.reduce((out, from) => rename(out, from, names[from] ?? from), text);
  show(files.map(f => ({ file: apply(f.file), code: apply(f.code) })), entry);
}

async function get(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(url);
  return response;
}

async function load() {
  const entry = current(), language = $('language').value, mine = ++ticket;
  // The address can be shared: a link opens the same template and language.
  history.replaceState(null, '', `?t=${entry.id}&lang=${language}`);
  let loaded = [];
  try {
    loaded = await Promise.all((entry.files?.[language] ?? []).map(async file =>
      ({ file, code: await (await get(`../library/${entry.category}/${entry.id}/${language}/${file}`)).text() })));
    broken = false;
  } catch { broken = true; }
  if (mine !== ticket) return;
  files = loaded;
  render();
}

function reset() {
  names = {};
  values = current().generator ? defaults(current().id) : {};
}

$('project').addEventListener('input', render);
$('zip').addEventListener('click', () => packed && downloadZip(packed.name, packed.files));

try {
  entries = await (await get('../library/index.json')).json();
  entries = entries.filter(e => e.category === category);
  $('template').append(...entries.map(e => new Option(e.title.en, e.id)));
  if (entries.some(e => e.id === params.get('t'))) $('template').value = params.get('t');
  if (params.get('lang') === 'java') $('language').value = 'java';
  reset();
  $('template').addEventListener('input', () => { reset(); load(); });
  $('language').addEventListener('input', load);
  await load();
} catch { broken = true; render(); }
