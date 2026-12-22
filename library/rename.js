export const isName = text => /^[A-Z][A-Za-z0-9]*$/.test(text);

const lower = s => s[0].toLowerCase() + s.slice(1);

/** Renames Order, order, Orders and compounds such as InMemoryOrderRepository, but not "Ordering". */
export function rename(text, from, to) {
  if (!isName(to) || from === to) return text;
  return text
    .replace(new RegExp(`${from}(?=s?(?![a-z]))`, 'g'), to)
    .replace(new RegExp(`(?<![A-Za-z])${lower(from)}(?=s?(?![a-z]))`, 'g'), lower(to));
}
