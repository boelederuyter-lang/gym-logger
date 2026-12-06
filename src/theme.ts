import { getSettings, onSettings, type Theme } from './settings';

// Light or dark mode. "auto" follows the phone. The CSS reads the data-theme attribute
// on <html>: no attribute means auto, 'light' or 'dark' forces that look.

const BAR = { light: '#eef1f6', dark: '#0a0c11' };

export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  if (theme === 'auto') delete root.dataset.theme;
  else root.dataset.theme = theme;
  // The colour of the iPhone status bar follows the chosen theme too.
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => {
    const forMedia = m.media.includes('dark') ? 'dark' : 'light';
    m.content = BAR[theme === 'auto' ? forMedia : theme];
  });
}

/** Applies the saved theme now and again whenever it changes. */
export function initTheme() {
  applyTheme(getSettings().theme);
  onSettings((s) => applyTheme(s.theme));
}
