// Light or dark: follows the device until the student picks one. Loaded in <head> so the page never flashes.
(() => {
  const KEY = 'samvaad-theme', dark = matchMedia('(prefers-color-scheme: dark)');
  const saved = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  const apply = () => {
    const t = ['light', 'dark'].includes(saved()) ? saved() : dark.matches ? 'dark' : 'light';
    document.documentElement.dataset.theme = t;
    document.querySelectorAll('[data-theme-set]').forEach(b => b.setAttribute('aria-pressed', b.dataset.themeSet === t));
  };
  apply();
  dark.addEventListener('change', apply); addEventListener('storage', apply); addEventListener('themebuttons', apply);
  document.addEventListener('DOMContentLoaded', apply);
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-theme-set]');
    if (b) { try { localStorage.setItem(KEY, b.dataset.themeSet); } catch { document.documentElement.dataset.theme = b.dataset.themeSet; return; } apply(); }
  });
})();
