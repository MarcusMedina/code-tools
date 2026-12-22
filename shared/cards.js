import { copyButton } from './app.js';
import { tokenize } from './highlight.js';
import { zip } from './zip.js';

function download(file, content, type = 'text/plain') {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = file.slice(file.lastIndexOf('/') + 1);
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const element = (tag, text = '', className = '') => {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = className;
  return node;
};

/** A highlighted file with copy and download. All content is inserted as text. */
export function fileCard({ file, code }, t) {
  const pre = element('pre', '', 'code');
  pre.append(...tokenize(code).map(([text, kind]) => kind ? element('span', text, `tok-${kind}`) : text));
  const copy = element('button', t('copy'));
  const save = element('button', t('download'));
  copy.type = save.type = 'button';
  copyButton(copy, () => code, t);
  save.addEventListener('click', () => download(file, code));
  const row = element('div', '', 'row');
  row.append(copy, save);
  const card = element('div', '', 'card');
  card.append(element('h2', file), row, pre);
  return card;
}

export const downloadZip = (name, files) => download(`${name}.zip`, zip(files), 'application/zip');
