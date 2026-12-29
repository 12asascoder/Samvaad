// A small neural network written from scratch: hashed word and letter-group inputs → 16 tanh units → 1 sigmoid.
// It is trained by tools/build.mjs on this project's own examples. Nothing pretrained, nothing downloaded.
import { features, judge } from './classifier.js';
export const INPUTS = 384, HIDDEN = 16;

const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0) % INPUTS; };
/** Active input numbers and their shared strength. Letter groups let the network cope with misspellings. */
export function encode(text) {
  const { set, toks } = features(text), on = new Set();
  set.forEach(f => on.add(hash('w' + f)));
  toks.forEach(t => { const p = `<${t}>`; for (let i = 0; i + 3 <= p.length; i++) on.add(hash('c' + p.slice(i, i + 3))); });
  return { on: [...on], v: on.size ? 2 / Math.sqrt(on.size) : 0 };
}
/** net: { h: weights input→hidden, hb: hidden biases, o: weights hidden→output, ob: output bias } */
export function forward(net, x) {
  const a = Array.from({ length: HIDDEN }, (_, j) => { let z = net.hb[j]; for (const i of x.on) z += net.h[i * HIDDEN + j] * x.v; return Math.tanh(z); });
  return { a, p: 1 / (1 + Math.exp(-a.reduce((z, y, j) => z + y * net.o[j], net.ob))) };
}
/** Backpropagation, one example at a time, with momentum, weight decay and input dropout. r: seeded random numbers. */
export function trainNet(rows, r, { epochs = 80, rate = 0.05, decay = 2e-4, drop = 0.2 } = {}) {
  const w = n => Float64Array.from({ length: n }, () => (r() - 0.5) * 0.4);
  const net = { h: w(INPUTS * HIDDEN), hb: w(HIDDEN), o: w(HIDDEN), ob: 0 }, mo = new Float64Array(HIDDEN), data = rows.map(([t, y]) => ({ x: encode(t), y }));
  for (let e = 0; e < epochs; e++) {
    for (let i = data.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [data[i], data[j]] = [data[j], data[i]]; }
    for (const { x, y } of data) {
      const xd = { on: x.on.filter(() => r() >= drop), v: x.v / (1 - drop) }, { a, p } = forward(net, xd), err = p - y;
      for (let j = 0; j < HIDDEN; j++) {
        const back = err * net.o[j] * (1 - a[j] * a[j]);
        mo[j] = 0.5 * mo[j] - rate * (err * a[j] + decay * net.o[j]); net.o[j] += mo[j]; net.hb[j] -= rate * back;
        for (const i of xd.on) { const k = i * HIDDEN + j; net.h[k] -= rate * (back * xd.v + decay * net.h[k]); }
      }
      net.ob -= rate * err;
    }
  }
  // Inputs never seen in training still hold their random starting values, so silence them.
  const used = new Set(data.flatMap(d => d.x.on));
  for (let i = 0; i < INPUTS; i++) if (!used.has(i)) net.h.fill(0, i * HIDDEN, (i + 1) * HIDDEN);
  return net;
}

// ---------- Compact storage: one signed byte per weight ----------
export function pack(net) {
  const all = [...net.h, ...net.hb, ...net.o, net.ob], scale = Math.max(...all.map(Math.abs)) / 127;
  return { scale: +scale.toPrecision(6), w: btoa(String.fromCharCode(...all.map(v => Math.round(v / scale) & 255))) };
}
const opened = new WeakMap();
function unpack(p) {
  if (!opened.has(p)) {
    const v = Float32Array.from(atob(p.w), c => (c.charCodeAt(0) << 24 >> 24) * p.scale), n = INPUTS * HIDDEN;
    opened.set(p, { h: v.subarray(0, n), hb: v.subarray(n, n + HIDDEN), o: v.subarray(n + HIDDEN, n + 2 * HIDDEN), ob: v[n + 2 * HIDDEN] });
  }
  return opened.get(p);
}

// ---------- The verdict the app uses ----------
export const SURE = 0.85;
/** model: { lr, nets: [packed, …] }. Averages the two kinds of model and says "unsure" when they are not confident,
 *  when almost no word is familiar, or when a known word is negated in a way training never covered. */
export function check(model, text) {
  const l = judge(model.lr, text), x = encode(text);
  const n = model.nets.reduce((s, net) => s + forward(unpack(net), x).p, 0) / model.nets.length;
  const p = (l.p + n) / 2, lost = /^\W*(i\s+)?(do\s*n.?t|do not) know\b|^\W*(idk|no idea|not sure)\b/i.test(text) || l.known < 1 || l.coverage < 0.2 || l.flipped;
  return { verdict: !lost && p >= SURE ? 'correct' : !lost && p <= 1 - SURE ? 'incorrect' : 'unsure', p };
}
