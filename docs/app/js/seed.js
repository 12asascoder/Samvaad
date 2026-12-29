// MOCK DATA. These students are invented and their answers come from a seeded random simulation.
// They exist only to give the learning engine a starting guess, and are stored in "samvaad-mock".
import { CONCEPTS, TYPES } from './content.js';
import { all, putAll, MOCK_DB } from './db.js';

export const rng = seed => () => { // mulberry32
  seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const NAMES = ['Asha', 'Bilal', 'Chandni', 'Dinesh', 'Esther', 'Firoz'];
const START = Date.UTC(2026, 0, 5, 11);

export function mockRows() {
  const r = rng(8), students = [], attempts = [], feedback = [];
  NAMES.forEach((n, i) => {
    const s = { id: `mock-${i + 1}`, name: `${n} (mock student)`, isMock: true, ability: 0.45 + i * 0.05 };
    students.push(s);
    CONCEPTS.forEach((c, ci) => {
      for (let k = 0; k < 3; k++) {
        const explanationType = TYPES[Math.floor(r() * 4)];
        const base = { studentId: s.id, isMock: true, conceptId: c.id, explanationType, at: START + (i * 97 + ci * 24 + k) * 3600e3 };
        const correct = r() < s.ability + k * 0.08;
        attempts.push({ id: attempts.length + 1, ...base, questionId: `${c.id}:${k}`, correct, isNew: true, rewards: true, ms: Math.round(12000 + r() * 40000) });
        feedback.push({ id: feedback.length + 1, ...base, answer: r() < 0.6 ? 'sense' : ['hard', 'easy', 'another'][Math.floor(r() * 3)] });
      }
    });
  });
  return { students, attempts, feedback };
}
export async function loadMock() {
  if (!(await all('students', MOCK_DB)).length) {
    const rows = mockRows();
    // students last: their presence marks the seed as complete
    for (const t of ['attempts', 'feedback', 'students']) await putAll(t, rows[t], MOCK_DB);
  }
  return { students: await all('students', MOCK_DB), attempts: await all('attempts', MOCK_DB) };
}
