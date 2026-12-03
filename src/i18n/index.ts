import { useSyncExternalStore } from 'react';
import {
  type Catalog,
  detectLang,
  getI18nState,
  type Lang,
  LANG_KEY,
  langDef,
  parseLang,
  setI18nState,
  type T,
  translate,
  translateContent,
  type Tx,
} from './core';

export * from './core';

// The language the whole app is shown in. Like the theme, it belongs to this device, not to the Builder
// Key, so it lives in its own localStorage key. public/lang-boot.js sets <html lang dir> before the first paint so an
// Arabic page never flashes left to right; this module keeps them in step with the menu.

// Each language's catalog is its own file, fetched only when that language is picked. English needs none.
const CATALOGS = import.meta.glob<Catalog>('./content/*.json', { import: 'default' });
const loaded: Partial<Record<Lang, Catalog>> = { en: {} };

export function loadCatalog(lang: Lang): Promise<Catalog> {
  const ready = loaded[lang];
  if (ready) return Promise.resolve(ready);
  const load = CATALOGS[`./content/${lang}.json`];
  if (!load) return Promise.resolve((loaded[lang] = {}));
  return load().then(
    (catalog) => (loaded[lang] = catalog),
    // Offline, or the file vanished in a deploy: show the English words rather than nothing.
    () => ({}),
  );
}

let wanted: Lang = 'en';
const listeners = new Set<() => void>();

// The backend type-checks shared game code without the browser's types, so reach the page through a small shape.
type Page = { documentElement: { lang: string; dir: string } };

function tagHtml(lang: Lang) {
  const page = (globalThis as { document?: Page }).document;
  if (!page) return;
  const def = langDef(lang);
  page.documentElement.lang = def.tag;
  page.documentElement.dir = def.dir;
}

/** Switches once the language's catalog is in, so the menus and the levels change together. */
function apply(lang: Lang): Promise<void> {
  wanted = lang;
  tagHtml(lang);
  return loadCatalog(lang).then((content) => {
    const state = getI18nState();
    if (wanted !== lang || (state.lang === lang && state.content === content)) return;
    setI18nState({ lang, content });
    listeners.forEach((l) => l());
  });
}

/** Read the saved choice (or the browser's language), tag <html>, and fetch its words. Call once at start-up. */
export function startLangWatch(): Promise<void> {
  let saved: Lang | null = null;
  try {
    saved = parseLang(localStorage.getItem(LANG_KEY));
  } catch {
    // Storage is blocked, so follow the browser.
  }
  return apply(saved ?? detectLang(typeof navigator === 'undefined' ? [] : navigator.languages ?? [navigator.language]));
}

export function setLang(next: Lang): Promise<void> {
  try {
    localStorage.setItem(LANG_KEY, next);
  } catch {
    // Not saved; the choice still lasts until the tab closes.
  }
  return apply(next);
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

const useI18n = () => useSyncExternalStore(subscribe, getI18nState, getI18nState);

export function useLang(): Lang {
  return useI18n().lang;
}

/** `t('home.story')` in the language picked in the menu. Re-renders when the language changes. */
export function useT(): T {
  const { lang } = useI18n();
  return (key, vars) => translate(lang, key, vars);
}

/** `tx(level.title)`: words from src/data in the language picked in the menu. Re-renders when the language changes. */
export function useTx(): Tx {
  const { content, lang } = useI18n();
  return (text, vars) => translateContent(content, text, vars, lang);
}
