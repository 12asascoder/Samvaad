// Word features and a small logistic-regression model for short typed answers.
// The app combines it with the neural network in neural.js.
// Trained by tools/build.mjs on the hand-written examples in tools/training.mjs. No pretrained parts.
const STOP = new Set('a an the of to in on at is are was were be been it its this that these those and or so as by for from with has have had do does did can could will would than then them they their there he she his her you your i we our my me us when which what who because since due up out into over just also very really'.split(' '));
const NEG = new Set(['no', 'not', 'without', 'never', 'cannot', 'nothing', 'none']);
const stem = w => w.length > 4 ? w.replace(/(ings?|edly|ed|es|s|ly)$/, '').replace(/([^aeiouls])\1$/, '$1').replace(/e$/, '') : w.replace(/s$/, '');

export function words(text) {
  return text.toLowerCase().replace(/[’']/g, '').replace(/\b(dont|doesnt|isnt|arent|wasnt|cant|wont|didnt|couldnt)\b/g, 'not').replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(w => w && !STOP.has(w));
}
function near(a, b) { // true when the words differ by a single typing slip
  if (Math.abs(a.length - b.length) > 1 || a[0] !== b[0]) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const x = a.slice(i), y = b.slice(i);
  return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}
// vocab: optional Set of known stems, used to forgive small spelling slips.
export function features(text, vocab) {
  const out = new Set(), toks = [];
  let neg = 0;
  for (const w of words(text)) {
    if (NEG.has(w)) { neg = 2; out.add('NOT'); continue; }
    let s = stem(w);
    if (vocab && !vocab.has(s) && s.length >= 4) s = [...vocab].find(v => v.length >= 4 && near(s, v)) ?? s;
    const f = neg-- > 0 ? 'not_' + s : s;
    toks.push(f); out.add(f);
  }
  toks.forEach((t, i) => i && out.add(toks[i - 1] + ' ' + t));
  return { set: out, toks };
}
export const LIMITS = { yes: 0.8, no: 0.2, coverage: 0.5, minKnown: 2 };

// Returns { verdict: 'correct' | 'incorrect' | 'unsure', p }
export function judge(model, text) {
  const vocab = new Set(Object.keys(model.w).filter(k => !k.includes(' ') && k !== 'NOT').map(k => k.replace(/^not_/, '')));
  const { set, toks } = features(text, vocab);
  const w = f => Object.hasOwn(model.w, f) ? model.w[f] : 0; // own keys only: "constructor" is not a trained word
  let z = model.b;
  for (const f of set) z += w(f);
  const p = 1 / (1 + Math.exp(-z));
  const known = toks.filter(t => /[a-z]/.test(t) && Object.hasOwn(model.w, t)).length;
  // An important word used in a negated (or un-negated) way we never trained on could flip the meaning.
  const flipped = toks.some(t => !Object.hasOwn(model.w, t) && Math.abs(w(t.startsWith('not_') ? t.slice(4) : 'not_' + t)) > 0.3);
  const lost = known < LIMITS.minKnown || known / toks.length < LIMITS.coverage;
  const verdict = lost || flipped ? 'unsure' : p >= LIMITS.yes ? 'correct' : p <= LIMITS.no ? 'incorrect' : 'unsure';
  return { verdict, p, known, coverage: known / toks.length || 0, flipped };
}
// Batch gradient descent with L2. rows: [[text, 0|1], …]. Deterministic.
export function train(rows, { epochs = 600, rate = 0.3, l2 = 0.004 } = {}) {
  const X = rows.map(([t]) => [...features(t).set]), w = {};
  let b = 0;
  X.flat().forEach(f => w[f] = 0);
  for (let e = 0; e < epochs; e++) {
    const g = {}; let gb = 0;
    X.forEach((x, i) => {
      const err = 1 / (1 + Math.exp(-x.reduce((z, f) => z + w[f], b))) - rows[i][1];
      gb += err; x.forEach(f => g[f] = (g[f] ?? 0) + err);
    });
    b -= rate * gb / rows.length;
    for (const f in w) w[f] -= rate * (g[f] / rows.length + l2 * w[f]);
  }
  for (const f in w) w[f] = +w[f].toFixed(3);
  return { b: +b.toFixed(3), w };
}
