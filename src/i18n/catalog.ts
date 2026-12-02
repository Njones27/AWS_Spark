import { DEFAULT_TOWN_LABEL } from '../components/canvas/saved';
import { PICK_WHEN } from '../data/alternatives';
import { CHAPTERS } from '../data/chapters';
import { TERMS } from '../data/glossary';
import { MISTAKES, RULES } from '../data/rules';
import { CATEGORIES, SERVICE_LIST } from '../data/services';
import { STARTERS } from '../data/starters';
import type { BandText } from '../data/types';
import { UPDATES } from '../data/updates';

// Every piece of English in src/data that the app shows, so each language's catalog (src/i18n/content/<lang>.json) can be
// checked for gaps. A catalog maps these exact English words to that language's words. Change a sentence here and its
// old translation stops matching: the test then lists it, and until it is translated the app shows the new English.

const variants = (text: BandText): string[] => (typeof text === 'string' ? [text] : Object.values(text));

/** The words of levels, chapters, services, arrows, the glossary and the Playground starters. Must all be translated. */
export function contentStrings(): string[] {
  const out: string[] = [];
  const add = (...texts: (string | undefined)[]) => {
    for (const s of texts) if (s && /\p{L}/u.test(s)) out.push(s);
  };

  for (const c of CHAPTERS) {
    add(c.eyebrow, c.title, c.blurb, c.unit, ...Object.values(c.cast), ...variants(c.ending));
    for (const l of c.levels) {
      add(l.title, l.concept, ...variants(l.goal), l.lesson.title, ...variants(l.lesson.text));
      for (const b of l.intro) add(...variants(b.text));
      for (const h of l.hints) add(...variants(h));
      for (const r of l.requires ?? []) add(r.label);
      for (const n of l.nodes) add(n.label);
    }
  }
  for (const s of SERVICE_LIST) add(s.job, ...Object.values(s.blurb), s.category === 'town' ? s.name : undefined);
  for (const c of CATEGORIES) add(c.label);
  for (const r of RULES) {
    add(r.verb);
    for (const tech of [false, true]) {
      const m = r.made?.[tech ? 'tech' : 'simple'];
      if (m) add(m.text, m.vars.who);
      else add(tech ? r.tech : r.simple);
    }
  }
  for (const m of MISTAKES) add(m.simple, m.tech);
  for (const term of TERMS) add(term.title, term.def);
  add(...Object.values(PICK_WHEN));
  add(DEFAULT_TOWN_LABEL);
  for (const s of STARTERS) {
    add(s.title, s.examples, s.diagram.goal?.what);
    for (const n of s.diagram.nodes) add(n.label);
  }
  return [...new Set(out)];
}

/** What's new entries. Translated when they can be, but a new entry may ship in English first. */
export function updateStrings(): string[] {
  return [...new Set(UPDATES.flatMap((u) => [u.title, u.body]))];
}
