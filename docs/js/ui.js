// Small shared pieces: safe HTML templates, app state, saving, dialogs, read-aloud.
import * as db from './db.js';
import { masteryOf, priorFromMock } from './engine.js';

class Safe { constructor(s) { this.s = s; } toString() { return this.s; } }
const esc = v => v instanceof Safe ? v.s : Array.isArray(v) ? v.map(esc).join('') : v == null || v === false ? '' :
  String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
/** Every ${value} is escaped unless it is itself h`…` or raw(…). */
export const h = (parts, ...vals) => new Safe(parts.reduce((o, p, i) => o + esc(vals[i - 1]) + p));
export const raw = s => new Safe(s); // only for shipped content, never for student text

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
