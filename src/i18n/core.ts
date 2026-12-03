import { ar } from './strings/ar';
import { de } from './strings/de';
import { en, type MessageKey, type Messages } from './strings/en';
import { es } from './strings/es';
import { fr } from './strings/fr';
import { hi } from './strings/hi';
import { it } from './strings/it';
import { ja } from './strings/ja';
import { ko } from './strings/ko';
import { pt } from './strings/pt';
import { ru } from './strings/ru';
import { zh } from './strings/zh';

// The words themselves, with no React, browser or Vite code, so shared game logic (src/data, src/engine) can use them
// anywhere, including the backend Lambda that checks shared designs. index.ts adds loading, the hooks and <html> tags.

export type { MessageKey } from './strings/en';

export type Lang = 'en' | 'es' | 'fr' | 'de' | 'pt' | 'it' | 'ru' | 'ar' | 'hi' | 'zh' | 'ja' | 'ko';

export interface LanguageDef {
  id: Lang;
  /** The language's name in its own language, as the menu shows it. */
  name: string;
  /** The English name, for the menu's tooltip and for people who can't read the script. */
  english: string;
  dir: 'ltr' | 'rtl';
  /** The BCP 47 tag for <html lang>, which picks the right fonts and line breaking. */
  tag: string;
}

export const LANGUAGES: LanguageDef[] = [
  { id: 'en', name: 'English', english: 'English', dir: 'ltr', tag: 'en' },
  { id: 'es', name: 'Español', english: 'Spanish', dir: 'ltr', tag: 'es' },
  { id: 'fr', name: 'Français', english: 'French', dir: 'ltr', tag: 'fr' },
  { id: 'de', name: 'Deutsch', english: 'German', dir: 'ltr', tag: 'de' },
  { id: 'pt', name: 'Português', english: 'Portuguese', dir: 'ltr', tag: 'pt-BR' },
  { id: 'it', name: 'Italiano', english: 'Italian', dir: 'ltr', tag: 'it' },
  { id: 'ru', name: 'Русский', english: 'Russian', dir: 'ltr', tag: 'ru' },
  { id: 'ar', name: 'العربية', english: 'Arabic', dir: 'rtl', tag: 'ar' },
  { id: 'hi', name: 'हिन्दी', english: 'Hindi', dir: 'ltr', tag: 'hi' },
  { id: 'zh', name: '中文', english: 'Chinese', dir: 'ltr', tag: 'zh-Hans' },
  { id: 'ja', name: '日本語', english: 'Japanese', dir: 'ltr', tag: 'ja' },
  { id: 'ko', name: '한국어', english: 'Korean', dir: 'ltr', tag: 'ko' },
];

export const MESSAGES: Record<Lang, Messages> = { en, es, fr, de, pt, it, ru, ar, hi, zh, ja, ko };

/** Keep in step with public/lang-boot.js. */
export const LANG_KEY = 'spark-lang';

export function parseLang(raw: string | null | undefined): Lang | null {
  if (!raw) return null;
  return LANGUAGES.some((l) => l.id === raw) ? (raw as Lang) : null;
}

/** The first of the browser's languages Spark has, matched on the main part ("pt-BR" → pt, "zh-TW" → zh). */
export function detectLang(preferred: readonly string[]): Lang {
  for (const tag of preferred) {
    const found = parseLang(tag.toLowerCase().split('-')[0]);
    if (found) return found;
  }
  return 'en';
}

export const langDef = (lang: Lang): LanguageDef => LANGUAGES.find((l) => l.id === lang)!;

/** The words for `key` in `lang`, with each {name} filled in from `vars`. Falls back to English. */
export function translate(lang: Lang, key: MessageKey, vars?: Record<string, string | number>): string {
  return fill(MESSAGES[lang][key] ?? en[key], vars);
}

/** Level stories, service cards, arrow sentences and the rest of src/data, keyed by their English text. */
export type Catalog = Record<string, string>;

const fill = (text: string, vars?: Record<string, string | number>) =>
  vars ? text.replace(/\{(\w+)\}/g, (whole, name: string) => (name in vars ? String(vars[name]) : whole)) : text;

/** `text` (English words from src/data) in the language's catalog, with each {name} filled in. Falls back to English. */
export function translateContent(catalog: Catalog, text: string, vars?: Record<string, string | number>): string {
  return fill(catalog[text] ?? text, vars);
}

interface State {
  lang: Lang;
  content: Catalog;
}

let state: State = { lang: 'en', content: {} };

export const getI18nState = (): State => state;
export const setI18nState = (next: State) => {
  state = next;
};

export const getLang = () => state.lang;

export type T = (key: MessageKey, vars?: Record<string, string | number>) => string;
export type Tx = (text: string, vars?: Record<string, string | number>) => string;

/**
 * The words for code outside components (sentence builders in src/engine and src/data). The component that shows the
 * result must itself call useT() or useTx(), so it re-renders when the language changes.
 */
export const t: T = (key, vars) => translate(state.lang, key, vars);
export const tx: Tx = (text, vars) => translateContent(state.content, text, vars);
