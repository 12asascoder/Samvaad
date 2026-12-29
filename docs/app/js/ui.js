// Small shared pieces: safe HTML templates, app state, saving, dialogs, read-aloud.
import * as db from './db.js';
import { masteryOf, priorFromMock } from './engine.js';

class Safe { constructor(s) { this.s = s; } toString() { return this.s; } }
const esc = v => v instanceof Safe ? v.s : Array.isArray(v) ? v.map(esc).join('') : v == null || v === false ? '' :
  String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
/** Every ${value} is escaped unless it is itself h`…` or raw(…). */
export const h = (parts, ...vals) => new Safe(parts.reduce((o, p, i) => o + esc(vals[i - 1]) + p));
export const raw = s => new Safe(s); // only for shipped content, never for student text

const ICONS = {
  learn: '<path d="M12 6.5C10 5 7 4.500 3.500 4.500v13C7 17.500 10 18 12 19.500c2-1.500 5-2 8.500-2v-13C17 4.500 14 5 12 6.500Zm0 0v13"/>',
  express: '<path d="M4.500 5h15a1.500 1.500 0 0 1 1.500 1.500v9a1.500 1.500 0 0 1-1.500 1.500H11l-4.500 3.500V17h-2A1.500 1.500 0 0 1 3 15.500v-9A1.500 1.500 0 0 1 4.500 5Z"/>',
  prepare: '<path d="M5 6h14a1.500 1.500 0 0 1 1.500 1.500v11A1.500 1.500 0 0 1 19 20H5a1.500 1.500 0 0 1-1.500-1.500v-11A1.500 1.500 0 0 1 5 6Zm-1.500 5h17M8 3.500V8m8-4.500V8"/>',
  reflect: '<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500c.7-4 3.700-6 7.500-6s6.800 2 7.500 6"/>',
  speak: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>',
  child: '<circle cx="12" cy="12" r="8.500"/><path d="M8.500 14.500c1.800 2.300 5.200 2.300 7 0M9 9.500v.5m6-.5v.5"/>',
  skeptic: '<circle cx="12" cy="12" r="8.500"/><path d="M8.500 15.500h7M8 8.500l2.500 1M16 8l-2.500 1.500M9 11v.5m6-.5v.5"/>',
  friend: '<circle cx="12" cy="12" r="8.500"/><path d="M9.700 9.700a2.400 2.400 0 1 1 3.300 2.200c-.7.300-1 .8-1 1.600m0 2.500v.3"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.500v2m0 15v2M2.500 12h2m15 0h2M5.300 5.300l1.400 1.400m10.600 10.600 1.400 1.400m0-13.400-1.400 1.400M6.700 17.300l-1.400 1.400"/>',
  moon: '<path d="M20 14.500A8 8 0 0 1 9.500 4a8 8 0 1 0 10.500 10.500Z"/>',
};
export const icon = k => raw(`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg>`);
/** A concept's own diagram as a picture, without its labels. */
export const thumb = c => raw(`<span class="thumb" aria-hidden="true">${c.explanations.diagram.svg.replace(' role="img"', '')}</span>`);
export const themeSwitch = h`<div class="theme" role="group" aria-label="Appearance"><button type="button" data-theme-set="light" aria-label="Light">${icon('sun')}</button><button type="button" data-theme-set="dark" aria-label="Dark">${icon('moon')}</button></div>`;

export const $ = (s, el = document) => el.querySelector(s);
export const ME = 'me'; // one learner per browser profile
export const S = { concepts: [], mock: { students: [], attempts: [] } }; // in-memory copy of the database
const MINE = ['attempts', 'mastery', 'speaking_sessions', 'feedback', 'suggestions', 'plans', 'voice_templates'];

export async function loadState() {
  S.concepts = await db.loadContent();
  S.student = await db.get('students', ME);
  await Promise.all(MINE.map(refresh));
}
export const refresh = async t => { S[t] = await db.all(t); };
export async function save(table, row) {
  row = { studentId: ME, isMock: false, at: Date.now(), ...row };
  const id = await db.put(table, row);
  await refresh(table);
  return { ...row, id };
}
export async function remove(table, id) { await db.del(table, id); await refresh(table); }
export async function saveStudent(patch) {
  S.student = { id: ME, isMock: false, createdAt: Date.now(), corrections: {}, ...S.student, ...patch };
  await db.put('students', S.student);
}
export const concept = id => S.concepts.find(c => c.id === id);

export function mastery(conceptId) {
  const fix = S.student?.corrections?.[`mastery:${conceptId}`]?.effect;
  const prior = priorFromMock(S.mock.attempts, conceptId) + (fix === 'more' ? 0.2 : fix === 'less' ? -0.1 : 0);
  return masteryOf(S.attempts, conceptId, prior);
}
export const saveMastery = conceptId => save('mastery', { conceptId, ...mastery(conceptId) });

export const say = msg => { $('#say').textContent = ''; setTimeout(() => $('#say').textContent = msg, 50); };
export function dialog(title, body, buttons = h`<button class="primary" data-do="closeDialog">OK</button>`) {
  $('#dlg').innerHTML = h`<h2 id="dlg-title">${title}</h2>${body}<div class="row">${buttons}</div>`;
  if (!$('#dlg').open) $('#dlg').showModal();
}
export const fmtDate = t => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
export const fmtWhen = t => new Date(t).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
export const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

export function download(name, type, text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

// ---------- Read aloud: only voices the browser reports as running on this device ----------
async function localVoice() {
  if (!('speechSynthesis' in window)) return null;
  let v = speechSynthesis.getVoices();
  if (!v.length) { // Chrome fills the list late
    await new Promise(r => { speechSynthesis.addEventListener('voiceschanged', r, { once: true }); setTimeout(r, 1000); });
    v = speechSynthesis.getVoices();
  }
  const local = v.filter(x => x.localService === true);
  return ['en-IN', 'en-GB', 'en'].map(l => local.find(x => x.lang.replace('_', '-').startsWith(l))).find(Boolean) ?? null;
}
export async function readAloud(text, note) {
  if (window.speechSynthesis?.speaking) return speechSynthesis.cancel();
  const voice = await localVoice();
  if (!voice) { note.textContent = 'This browser has no English voice that runs on your device, so please read the text instead.'; return; }
  // Separate sentences: some browsers cut off long passages.
  for (const part of text.match(/[^.!?]+[.!?]*["”’]*\s*/g) ?? [text]) {
    const u = new SpeechSynthesisUtterance(part); u.voice = voice; u.lang = voice.lang; u.rate = 0.95;
    speechSynthesis.speak(u);
  }
  note.textContent = `Reading with an on-device voice (${voice.name}). Press again to stop.`;
}
export const stopReading = () => window.speechSynthesis?.cancel();
