import { describe, expect, it } from 'vitest';

// The backend Lambda bundles shared game code from src/data and src/engine (to check shared designs). The browser
// entry, src/i18n/index.ts, uses React and Vite's import.meta.glob, which crash that Lambda on load. Shared code must
// import its words from src/i18n/core.ts instead.

const sources = import.meta.glob<string>(['../data/**/*.ts', '../engine/**/*.ts', '!**/*.test.ts'], {
  eager: true,
  query: '?raw',
  import: 'default',
});

describe('shared game code', () => {
  it('is checked', () => {
    expect(Object.keys(sources).length).toBeGreaterThan(10);
  });

  it.each(Object.keys(sources))('%s imports words from i18n/core, not the browser entry', (file) => {
    expect(sources[file]).not.toMatch(/from '(\.\.\/)+i18n'/);
  });
});
