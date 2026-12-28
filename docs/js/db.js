// IndexedDB access. Real student data lives in "samvaad"; the made-up example students live in a
// separate database, "samvaad-mock", with the same tables, so the two can never mix.
import { CONCEPTS, CONTENT_VERSION, TYPES } from './content.js';

export const REAL_DB = 'samvaad', MOCK_DB = 'samvaad-mock';
export const TABLES = {
  students: 'id', concepts: 'id', explanations: 'id', questions: 'id',
  attempts: '++', mastery: ['studentId', 'conceptId'], speaking_sessions: '++',
  feedback: '++', suggestions: '++', plans: '++',
  voice_templates: '++', // extra table: MFCC templates for key words
};
const CONTENT = ['concepts', 'explanations', 'questions'];
const conns = {};

export function open(name = REAL_DB) {
  return conns[name] ??= new Promise((res, rej) => {
    const r = indexedDB.open(name, 1);
    r.onupgradeneeded = () => {
      for (const [n, key] of Object.entries(TABLES))
        r.result.createObjectStore(n, key === '++' ? { keyPath: 'id', autoIncrement: true } : { keyPath: key });
    };
    r.onsuccess = () => {
      const close = () => { r.result.close(); delete conns[name]; };
      r.result.onversionchange = close; // another tab is deleting the data
      r.result.onclose = () => delete conns[name];
      res(r.result);
    };
    r.onerror = () => { delete conns[name]; rej(r.error); };
  });
}

// Run fn(store…) in one transaction. Resolves with fn's request result only once the data is committed.
async function tx(name, stores, mode, fn) {
  const db = await open(name);
  return new Promise((res, rej) => {
    const t = db.transaction(stores, mode);
    const out = fn(...[].concat(stores).map(s => t.objectStore(s)));
    t.oncomplete = () => res(out?.result);
    t.onerror = t.onabort = () => rej(t.error);
  });
}
export const all = (s, db) => tx(db, s, 'readonly', o => o.getAll());
export const get = (s, k, db) => tx(db, s, 'readonly', o => o.get(k));
export const put = (s, v, db) => tx(db, s, 'readwrite', o => o.put(v));
export const del = (s, k, db) => tx(db, s, 'readwrite', o => o.delete(k));
export const putAll = (s, rows, db) => tx(db, s, 'readwrite', o => { rows.forEach(r => o.put(r)); });

export function contentRows() {
  const concepts = [], explanations = [], questions = [];
  for (const c of CONCEPTS) {
    const { explanations: e, questions: q, ...rest } = c;
    concepts.push({ ...rest, order: concepts.length, version: CONTENT_VERSION });
    TYPES.forEach(type => explanations.push({ id: `${c.id}:${type}`, conceptId: c.id, type, body: e[type] }));
    q.forEach((x, i) => questions.push({ id: `${c.id}:${i}`, conceptId: c.id, n: i, ...x }));
  }
  return { concepts, explanations, questions };
}

// Copy the shipped lessons into IndexedDB when they are missing or out of date, then read them back.
export async function loadContent() {
  if ((await all('concepts'))[0]?.version !== CONTENT_VERSION) {
    const rows = contentRows();
    await tx(REAL_DB, CONTENT, 'readwrite', (...stores) => {
      stores.forEach((s, i) => { s.clear(); rows[CONTENT[i]].forEach(r => s.put(r)); });
    });
  }
  const [concepts, ex, qs] = await Promise.all(CONTENT.map(s => all(s)));
  concepts.sort((a, b) => a.order - b.order);
  return concepts.map(c => ({
    ...c,
    explanations: Object.fromEntries(ex.filter(e => e.conceptId === c.id).map(e => [e.type, e.body])),
    questions: qs.filter(q => q.conceptId === c.id).sort((a, b) => a.n - b.n),
  }));
}

export async function deleteEverything() {
  for (const name of [REAL_DB, MOCK_DB]) {
    if (conns[name]) { (await conns[name]).close(); delete conns[name]; }
    await new Promise((res, rej) => {
      const r = indexedDB.deleteDatabase(name);
      r.onsuccess = res; r.onerror = () => rej(r.error);
      r.onblocked = () => rej(new Error('Samvaad is open in another tab. Close it and try again.'));
    });
  }
}
