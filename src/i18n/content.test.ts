import { describe, expect, it } from 'vitest';
import { LANGUAGES, type Catalog } from '.';
import { contentStrings, updateStrings } from './catalog';

// Each language's catalog of level stories, service cards, arrow sentences and the rest of src/data. The English words
// are the keys, so a changed English sentence shows up here until its translations are updated too.

const catalogs = import.meta.glob<Catalog>('./content/*.json', { eager: true, import: 'default' });
const catalogOf = (lang: string) => catalogs[`./content/${lang}.json`];
const others = LANGUAGES.filter((l) => l.id !== 'en').map((l) => l.id);
const content = contentStrings();
const updates = updateStrings();
const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
/** Names that stay in English everywhere: what students will see in the real AWS console, and the town's own names. */
const KEEP = ['AWS', 'Amazon Web Services', 'Crumb & Co.', 'Maple Hollow', 'crumbandco.town'];

describe('content catalogs', () => {
  it('collects the words of every level, service and arrow', () => {
    expect(content.length).toBeGreaterThan(1000);
    expect(content).toContain('Open the Shop Window');
    expect(content).toContain('{name} sends its health numbers to CloudWatch.');
  });

  it('has no catalog for English, which needs none', () => {
    expect(catalogOf('en')).toBeUndefined();
  });

  it.each(others)('%s translates every sentence', (lang) => {
    const catalog = catalogOf(lang);
    expect(catalog, `src/i18n/content/${lang}.json`).toBeDefined();
    const missing = content.filter((s) => !catalog[s]?.trim());
    expect(missing).toEqual([]);
  });

  it.each(others)('%s keeps {placeholders} and AWS names', (lang) => {
    const catalog = catalogOf(lang);
    for (const [en, text] of Object.entries(catalog)) {
      expect(placeholders(text), en).toEqual(placeholders(en));
      for (const name of KEEP) if (en.includes(name)) expect(text, en).toContain(name);
    }
  });

  it.each(others)('%s has nothing left over from words the app no longer uses', (lang) => {
    const known = new Set([...content, ...updates]);
    expect(Object.keys(catalogOf(lang)).filter((s) => !known.has(s))).toEqual([]);
  });
});
