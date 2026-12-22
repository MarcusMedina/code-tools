import { initPage, $ } from './app.js';
import { fileCard } from './cards.js';
import { rename, isName } from '../library/rename.js';

const category = document.body.dataset.category;
const pages = {
  structures: { en: ['Structures', 'Building blocks for a domain model and its data access.'], sv: ['Strukturer', 'Byggstenar för domänmodellen och dataåtkomsten.'] },
  patterns: { en: ['Design patterns', 'Classic patterns, each starting with the problem it solves.'], sv: ['Designmönster', 'Klassiska mönster, vart och ett börjar med problemet det löser.'] },
  algorithms: { en: ['Algorithms', 'Common algorithms, with when not to write them yourself.'], sv: ['Algoritmer', 'Vanliga algoritmer, och när du inte ska skriva dem själv.'] }
};
const common = {
  en: { home: 'Code tools', template: 'Template', language: 'Language', problem: 'The problem', avoid: 'When not to use it', rename: 'Rename', badname: 'Use PascalCase letters and digits.', download: 'Download', failed_load: 'Could not load the template.', note: 'C# assumes .NET 8 or later with ImplicitUsings. Java assumes 17 or later; some templates use Lombok.' },
  sv: { home: 'Code tools', template: 'Mall', language: 'Språk', problem: 'Problemet', avoid: 'När du inte ska använda det', rename: 'Byt namn på', badname: 'Använd PascalCase med bokstäver och siffror.', download: 'Ladda ner', failed_load: 'Mallen kunde inte laddas.', note: 'C# förutsätter .NET 8 eller senare med ImplicitUsings. Java förutsätter 17 eller senare; vissa mallar använder Lombok.' }
};
const strings = Object.fromEntries(['en', 'sv'].map(l => [l, { ...common[l], title: pages[category][l][0], lead: pages[category][l][1] }]));

let entries = [], files = [], names = {}, ticket = 0, broken = false;
const params = new URLSearchParams(location.search);
const { t, lang } = initPage(strings, render);
const current = () => entries.find(e => e.id === $('template').value);

function render() {
  const entry = current();
  if (!entry) { $('error').textContent = broken ? t('failed_load') : ''; return; }
  for (const option of $('template').options) option.textContent = entries.find(e => e.id === option.value).title[lang()];
  $('problem').textContent = entry.problem[lang()];
  $('avoid').textContent = entry.avoid[lang()];
  $('renames').replaceChildren(...entry.rename.map(from => {
    const label = document.createElement('label');
    label.textContent = `${t('rename')} ${from}`;
    const input = document.createElement('input');
    input.type = 'text';
    input.value = names[from] ?? from;
    input.autocomplete = 'off';
    input.addEventListener('input', () => { names[from] = input.value.trim(); renderFiles(); });
    label.append(input);
    return label;
  }));
  renderFiles();
}

function renderFiles() {
  const entry = current();
  const bad = Object.values(names).some(name => !isName(name));
  $('error').textContent = broken ? t('failed_load') : bad ? t('badname') : '';
  const apply = text => entry.rename.reduce((out, from) => rename(out, from, names[from] ?? from), text);
  $('output').replaceChildren(...files.map(f => fileCard({ file: apply(f.file), code: apply(f.code) }, t)));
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
    loaded = await Promise.all(entry.files[language].map(async file =>
      ({ file, code: await (await get(`../library/${entry.category}/${entry.id}/${language}/${file}`)).text() })));
    broken = false;
  } catch { broken = true; }
  if (mine !== ticket) return;
  files = loaded;
  render();
}

try {
  entries = await (await get('../library/index.json')).json();
  entries = entries.filter(e => e.category === category);
  $('template').append(...entries.map(e => new Option(e.title.en, e.id)));
  if (entries.some(e => e.id === params.get('t'))) $('template').value = params.get('t');
  if (params.get('lang') === 'java') $('language').value = 'java';
  $('template').addEventListener('input', () => { names = {}; load(); });
  $('language').addEventListener('input', load);
  await load();
} catch { broken = true; render(); }
