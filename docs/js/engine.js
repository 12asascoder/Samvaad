// Learning engine: Bayesian Knowledge Tracing for mastery, Thompson sampling for choosing explanations.
import { TYPES } from './content.js';

// ---------- Bayesian Knowledge Tracing ----------
// Hand-set parameters (not fitted: there is no real student data to fit them on).
export const BKT = { learn: 0.15, slip: 0.1, guess: { choice: 0.25, typed: 0.1, repeat: 0.5 }, prior: 0.3 };

export function bktStep(p, correct, guess) {
  const { slip, learn } = BKT;
  const post = correct ? p * (1 - slip) / (p * (1 - slip) + (1 - p) * guess)
                       : p * slip / (p * slip + (1 - p) * (1 - guess));
  return post + (1 - post) * learn;
}
// Starting mastery for a concept, from the mock students' first answers.
export function priorFromMock(mockAttempts, conceptId) {
  const first = new Map();
  for (const a of mockAttempts) if (a.conceptId === conceptId && !first.has(a.studentId)) first.set(a.studentId, a.correct);
  if (!first.size) return BKT.prior;
  const rate = [...first.values()].filter(Boolean).length / first.size, g = BKT.guess.choice;
  return Math.min(0.5, Math.max(0.15, (rate - g) / (1 - BKT.slip - g)));
}
// Mastery is always recomputed from the stored answers, so correcting or deleting one takes full effect.
// "Not sure" and disputed answers (correct === null) are not evidence either way.
export function masteryOf(attempts, conceptId, prior = BKT.prior) {
  const used = attempts.filter(a => a.conceptId === conceptId && a.correct !== null).sort((a, b) => a.id - b.id);
  const pKnow = used.reduce((p, a) => bktStep(p, a.correct, a.isNew ? BKT.guess[a.kind] ?? BKT.guess.choice : BKT.guess.repeat), prior);
  return { pKnow, n: used.length };
}
export const masteryLabel = ({ pKnow, n }) => !n ? 'not started' : pKnow < 0.4 ? 'just starting' : pKnow < 0.8 ? 'getting there' : n < 3 ? 'looking good' : 'strong';

// ---------- Thompson sampling ----------
const PRIOR_WEIGHT = 4; // mock data counts as this many answers, so ~4 real answers match its influence

// An answer earns a reward only if it is the first NEW question after an explanation.
const rewarded = attempts => attempts.filter(a => a.rewards && a.explanationType && a.correct !== null);

export function arms(attempts, mockAttempts, corrections = {}) {
  const mock = rewarded(mockAttempts), mine = rewarded(attempts);
  return Object.fromEntries(TYPES.map(type => {
    const m = mock.filter(a => a.explanationType === type), s = mine.filter(a => a.explanationType === type);
    const rate = (m.filter(a => a.correct).length + 1) / (m.length + 2);
    const wins = s.filter(a => a.correct).length, fix = corrections[`helps:${type}`]?.effect;
    const a = rate * PRIOR_WEIGHT + wins + (fix === 'more' ? 2 : 0);
    const b = (1 - rate) * PRIOR_WEIGHT + (s.length - wins) + (fix === 'less' ? 2 : 0);
    return [type, { a, b, n: s.length, wins, mean: a / (a + b), ownShare: s.length / (s.length + PRIOR_WEIGHT) }];
  }));
}
function normal(r) { return Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()); }
function gamma(k, r) { // Marsaglia & Tsang
  if (k < 1) return gamma(k + 1, r) * Math.pow(1 - r(), 1 / k);
  const d = k - 1 / 3, c = 1 / Math.sqrt(9 * d);
  for (;;) {
    const x = normal(r), v = (1 + c * x) ** 3;
    if (v > 0 && Math.log(1 - r()) < 0.5 * x * x + d - d * v + d * Math.log(v)) return d * v;
  }
}
export function sampleBeta(a, b, r = Math.random) { const x = gamma(a, r); return x / (x + gamma(b, r)); }

export function pickExplanation(armMap, exclude = [], r = Math.random) {
  const open = TYPES.filter(t => !exclude.includes(t));
  return (open.length ? open : TYPES).map(t => [t, sampleBeta(armMap[t].a, armMap[t].b, r)]).sort((x, y) => y[1] - x[1])[0][0];
}

// ---------- Choosing questions ----------
// Unseen questions first. "Too easy" jumps to the typed question, which is hardest to guess.
export function pickQuestion(questions, attempts, preferTyped = false) {
  const lastSeen = new Map();
  attempts.forEach(a => lastSeen.set(a.questionId, Math.max(a.id, lastSeen.get(a.questionId) ?? 0)));
  const fresh = questions.filter(q => !lastSeen.has(q.id));
  if (fresh.length) return { question: (preferTyped && fresh.find(q => q.kind === 'typed')) || fresh[0], isNew: true };
  return { question: [...questions].sort((a, b) => lastSeen.get(a.id) - lastSeen.get(b.id))[0], isNew: false };
}
