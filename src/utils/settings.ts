// Kept on this device only, so each person can choose their own.
export type Language = 'ms' | 'en';
export type Theme = 'system' | 'light' | 'dark';

const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const write = (key: string, value: string): void => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage is blocked. The choice lasts until the page closes.
  }
};

export const language: Language = read('language') === 'en' ? 'en' : 'ms';

/** Both languages sit next to each other, so a text cannot be added in only one. */
export const t = (ms: string, en: string): string => (language === 'en' ? en : ms);

/** Reloads, so every text changes at once. Forms keep their drafts. */
export const setLanguage = (next: Language): void => {
  write('language', next);
  window.location.reload();
};

let theme: Theme = (['light', 'dark'] as const).find((value) => value === read('theme')) ?? 'system';
export const getTheme = (): Theme => theme;

const applyTheme = () => {
  const dark = theme === 'dark' || (theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
};

export const setTheme = (next: Theme): void => {
  theme = next;
  write('theme', next);
  applyTheme();
};

/** Call once, before the first screen is drawn. */
export const startSettings = (): void => {
  document.documentElement.lang = language;
  applyTheme();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
};
