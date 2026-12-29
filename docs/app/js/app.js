// Start-up, routing, event handling and installation.
import { h, S, $, loadState, dialog, stopReading, icon, themeSwitch } from './ui.js';
import { loadMock } from './seed.js';
import { startBackground } from './background.js';
import { learnPage, lessonPage, lessonActions, leaveLesson } from './lesson.js';
import { expressPage, listenPage, expressActions, leavePerspective } from './express.js';
import { introPage, welcomePage, homePage, preparePage, reflectPage, aboutPage, dueBar, pageActions, checkAlerts, installButton, installed, leaveHome } from './pages.js';
import { speakPage, voiceActions, leaveSpeak } from './speak.js';

const DOCK = { learn: 'Learn', express: 'Express', prepare: 'Prepare', reflect: 'Reflect' };
const SECTION = { speak: 'express', listen: 'express', about: 'reflect' };
const TITLES = { home: 'Home', welcome: 'Welcome', speak: 'Say it aloud', listen: 'Listeners', about: 'How it works', ...DOCK };
let lastHash = null, skipIntro = false;

function view([page, a, b]) {
  switch (page) {
    case '': return introPage(skipIntro || !!S.student || matchMedia('(prefers-reduced-motion: reduce)').matches);
    case 'welcome': return welcomePage();
    case 'home': return homePage();
    case 'learn': return a ? lessonPage(a) : learnPage();
    case 'express': return expressPage();
    case 'listen': return listenPage(a, b);
    case 'speak': return speakPage(a);
    case 'prepare': return preparePage();
    case 'reflect': return reflectPage();
    case 'about': return aboutPage();
  }
}
function render() {
  const parts = location.hash.replace(/^#\/?/, '').split('/'), page = parts[0], moved = location.hash !== lastHash;
  if (page && page !== 'welcome' && page !== 'about' && !S.student) { if (page !== 'home') S.wanted = location.hash; return location.replace('#/welcome'); }
  if (moved) { leaveLesson(); leavePerspective(); leaveHome(); leaveSpeak(); stopReading(); if ($('#dlg').open) $('#dlg').close(); }
  lastHash = location.hash;
  const out = view(parts);
  if (!out) return location.replace('#/home');
  $('#main').innerHTML = out;
  const shell = page && page !== 'welcome' && !!S.student;
  document.body.dataset.page = page || 'intro';
  $('#top').hidden = $('#dock').hidden = !shell;
  $('#due').innerHTML = shell ? dueBar() : '';
  if (shell) {
    $('#top').innerHTML = h`<a class="brand" href="#/home">Samvaad</a><div>${themeSwitch}${installButton()}</div>`;
    dispatchEvent(new Event('themebuttons'));
    const on = SECTION[page] ?? page;
    $('#dock').innerHTML = h`${Object.entries(DOCK).map(([k, v]) => h`<a href="#/${k}" ${k === on ? 'aria-current=page' : ''}>${icon(k)}<span>${v}</span></a>`)}`;
  }
  document.title = TITLES[page] ? `${TITLES[page]} · Samvaad` : 'Samvaad';
  if (moved) { scrollTo(0, 0); if (lastHash) $('#main h1')?.focus({ preventScroll: true }); }
  else ($('#main [data-focus]') ?? $('#main h1'))?.focus();
}

// ---------- Install ----------
let installPrompt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; });
addEventListener('appinstalled', () => { installPrompt = null; document.querySelectorAll('.install').forEach(b => b.remove()); });
async function install() {
  if (installed()) return;
  if (installPrompt) { installPrompt.prompt(); await installPrompt.userChoice; installPrompt = null; return; }
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  dialog('Install Samvaad', ios ? h`<p>In Safari, tap the Share button, then “Add to Home Screen”.</p>`
    : h`<p>This browser hasn’t offered a one-tap install. Look in its menu for “Install app”, “Add to Home screen” or, in Safari on a Mac, File → “Add to Dock”.</p><p class="mute">Some browsers, such as Firefox on a computer, may not support installing. Samvaad still works offline there in a normal tab after the first load.</p>`);
}

const actions = { ...lessonActions, ...expressActions, ...voiceActions, ...pageActions, install,
  skipIntro() { skipIntro = true; return true; }, closeDialog() { $('#dlg').close(); }, skip() { $('#main').focus(); } };

// An action that resolves to true means "the data changed, draw the page again".
let busy = false;
async function run(name, arg, el) {
  if (busy || !actions[name]) return;
  busy = true;
  try { if (await actions[name](arg, el) === true) render(); }
  catch (e) { console.error(e); dialog('That didn’t work', h`<p>${e?.name === 'QuotaExceededError' ? 'This device has run out of space for Samvaad. Delete some recordings and try again.' : e?.message ?? 'Something went wrong.'}</p>`); }
  finally { busy = false; }
}
document.addEventListener('click', e => { const el = e.target.closest('[data-do]'); if (el && !el.disabled) { if (el.tagName === 'A') e.preventDefault(); run(el.dataset.do, el.dataset.arg, el); } });
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.dataset.submit) run(e.target.dataset.submit, e.target); });
addEventListener('hashchange', render);
// Show newly due reminders when the student comes back to an app that stayed open.
document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('#top').hidden) $('#due').innerHTML = dueBar(); });

setInterval(() => checkAlerts().catch(console.error), 30000);

startBackground($('.bg canvas'));
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(e => console.warn('Offline mode unavailable:', e.message));
try {
  S.mock = await loadMock();
  await loadState();
  if (S.student && !location.hash.slice(2)) history.replaceState(null, '', '#/home');
  render();
} catch (e) {
  console.error(e);
  $('#main').innerHTML = h`<div class="page narrow"><h1>Samvaad can’t store data here</h1><br><p>It needs this browser’s storage (IndexedDB) to work. Private windows sometimes block it. Try a normal window.</p><p class="mute small">${e?.message}</p></div>`;
}
