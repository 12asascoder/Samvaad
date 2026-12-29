// Voice measurement and key-word spotting. Everything here is plain signal processing on this device.
// It compares SOUNDS. It has no idea what was meant or whether it was right.
export const RATE = 16000;
const WIN = 400, HOP = 160, NFFT = 512, MELS = 26, COEFS = 12; // 25 ms windows, 10 ms steps

export function resample(x, from) { // average the input samples that fall in each output sample
  if (from === RATE) return x;
  const k = from / RATE, out = new Float32Array(Math.floor(x.length / k));
  for (let i = 0; i < out.length; i++) {
    if (k <= 1) { const p = i * k, j = Math.floor(p); out[i] = x[j] + ((x[j + 1] ?? x[j]) - x[j]) * (p - j); continue; }
    const a = Math.floor(i * k), b = Math.max(a + 1, Math.floor((i + 1) * k)); let s = 0;
    for (let j = a; j < b; j++) s += x[j];
    out[i] = s / (b - a);
  }
  return out;
}
export function rmsFrames(x) {
  const n = Math.max(0, Math.floor((x.length - WIN) / HOP) + 1), out = new Float32Array(n);
  for (let f = 0; f < n; f++) { let s = 0; for (let i = f * HOP; i < f * HOP + WIN; i++) s += x[i] * x[i]; out[f] = Math.sqrt(s / WIN); }
  return out;
}
const pct = (xs, p) => { const s = Float32Array.from(xs).sort(); return s[Math.floor(p * (s.length - 1))] ?? 0; };

// Which frames are louder than the background? Gaps under 0.1 s are bridged and clicks under 0.05 s dropped.
export function voiced(rms) {
  const loud = pct(rms, 0.95), floor = pct(rms, 0.1);
  const limit = Math.max(0.004, Math.min(floor * 3, loud * 0.25), loud * 0.08);
  const on = Array.from(rms, v => v > limit);
  const fix = (val, len) => { for (let i = 0; i < on.length;) { let j = i; while (j < on.length && on[j] === on[i]) j++; if (on[i] === val && j - i < len && i > 0 && j < on.length) on.fill(!val, i, j); i = j; } };
  fix(false, 10); fix(true, 5);
  return on;
}
/** Volume, pauses and speaking time, in seconds and dBFS (0 is the loudest the microphone can record). */
export function measure(x) {
  const rms = rmsFrames(x), on = voiced(rms), first = on.indexOf(true), last = on.lastIndexOf(true), dt = HOP / RATE;
  const db = v => 20 * Math.log10(Math.max(v, 1e-5));
  const out = { total: x.length / RATE, speaking: 0, pauses: 0, pauseTime: 0, longestPause: 0, volume: null, variation: null };
  if (first < 0) return out;
  const levels = Array.from(rms).filter((_, i) => on[i]);
  out.speaking = levels.length * dt;
  const mean = levels.reduce((a, b) => a + b * b, 0) / levels.length;
  out.volume = db(Math.sqrt(mean));
  out.variation = db(pct(levels, 0.9)) - db(pct(levels, 0.1));
  for (let i = first; i <= last;) { // a pause is a quiet gap of 0.3 s or more between two stretches of talking
    let j = i; while (j <= last && !on[j]) j++;
    const len = (j - i) * dt;
    if (len >= 0.3) { out.pauses++; out.pauseTime += len; out.longestPause = Math.max(out.longestPause, len); }
    i = j + 1;
  }
  return out;
}

// ---------- MFCC ----------
const mel = f => 2595 * Math.log10(1 + f / 700), hz = m => 700 * (10 ** (m / 2595) - 1);
const HAMMING = Float32Array.from({ length: WIN }, (_, i) => 0.54 - 0.46 * Math.cos(2 * Math.PI * i / (WIN - 1)));
const BANK = (() => { // triangular filters from 80 Hz to 7.6 kHz
  const lo = mel(80), hi = mel(7600), pts = Array.from({ length: MELS + 2 }, (_, i) => hz(lo + (hi - lo) * i / (MELS + 1)) * NFFT / RATE);
  return Array.from({ length: MELS }, (_, m) => { const w = []; for (let k = Math.ceil(pts[m]); k < pts[m + 2]; k++) w.push([k, k < pts[m + 1] ? (k - pts[m]) / (pts[m + 1] - pts[m]) : (pts[m + 2] - k) / (pts[m + 2] - pts[m + 1])]); return w; });
})();
const DCT = Array.from({ length: COEFS }, (_, c) => Float32Array.from({ length: MELS }, (_, m) => Math.sqrt(2 / MELS) * Math.cos(Math.PI * (c + 1) * (m + 0.5) / MELS) * (1 + 11 * Math.sin(Math.PI * (c + 1) / 22)) / 12));

export function fft(re, im) { // in place, radix 2
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) for (let i = 0; i < n; i += len) for (let k = 0; k < len / 2; k++) {
    const a = -2 * Math.PI * k / len, c = Math.cos(a), s = Math.sin(a), p = i + k, q = p + len / 2;
    const tr = re[q] * c - im[q] * s, ti = re[q] * s + im[q] * c;
    re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti;
  }
}
/** One Float32Array of 12 coefficients per 10 ms. Loudness is levelled first and the energy coefficient left out. */
export function mfcc(x) {
  const loud = pct(rmsFrames(x), 0.95) || 1, g = 0.1 / Math.max(loud, 1e-4), out = [];
  for (let f = 0; f + WIN <= x.length; f += HOP) {
    const re = new Float32Array(NFFT), im = new Float32Array(NFFT);
    for (let i = 0; i < WIN; i++) re[i] = g * (x[f + i] - 0.97 * (x[f + i - 1] ?? 0)) * HAMMING[i];
    fft(re, im);
    const e = BANK.map(w => { let s = 0; for (const [k, v] of w) s += v * (re[k] ** 2 + im[k] ** 2); return Math.log(s + 1e-3); });
    out.push(Float32Array.from(DCT, row => { let s = 0; for (let m = 0; m < MELS; m++) s += row[m] * e[m]; return s; }));
  }
  return out;
}

// ---------- Dynamic time warping ----------
const dist = (a, b) => { let s = 0; for (let i = 0; i < COEFS; i++) { const d = a[i] - b[i]; s += d * d; } return Math.sqrt(s); };
/** Slides a template through an utterance. Returns, for each frame, the average cost of the best match ending there.
 *  The allowed steps keep speaking speed between half and double that of the template. */
export function dtwCosts(tpl, utt) {
  const m = tpl.length, n = utt.length, INF = 1e9;
  let d1 = new Float32Array(n).fill(INF), d2 = d1, c1 = d1; // rows i-1, i-2 and the local costs of row i-1
  for (let i = 0; i < m; i++) {
    const c = new Float32Array(n), d = new Float32Array(n).fill(INF);
    for (let j = 0; j < n; j++) {
      c[j] = dist(tpl[i], utt[j]);
      if (i === 0) { d[j] = c[j]; continue; }
      const diag = j > 0 ? d1[j - 1] : INF, skipU = j > 1 ? d1[j - 2] : INF, skipT = j > 0 && i > 1 ? d2[j - 1] + c1[j] : INF;
      d[j] = Math.min(diag, skipU, skipT) + c[j];
    }
    d2 = d1; d1 = d; c1 = c;
  }
  return d1.map(v => v / m);
}
const best = a => a.reduce((x, y) => Math.min(x, y), 1e9);
const pad = t => [...Array(5).fill(t[0]), ...t, ...Array(5).fill(t.at(-1))];

const median = a => { const f = Array.from(a).filter(v => v < 1e6).sort((x, y) => x - y); return f[f.length >> 1] ?? 1e9; };
/** How far apart two random sounds from this student usually are. Lets one limit suit different voices. */
function spread(frames) {
  let s = 0, n = 0;
  for (let i = 0; i < frames.length; i += 7) for (let j = i + 20; j < frames.length; j += 13) { s += dist(frames[i], frames[j]); n++; }
  return n ? s / n : 1;
}
// 0 = identical, about 1 = unrelated. Tuned on synthetic voices (see README); lower it to be stricter.
export const LIMIT = 0.5;
/** Counts places in the recording that sound like each word. words: { word: [template, template, template] }.
 *  Two of the three samples must agree. "clear" is false when a word's samples sit close to another key word's. */
export function spot(x, words) {
  const u = mfcc(x), names = Object.keys(words), scale = spread(names.flatMap(w => words[w].flat())), out = {};
  for (const w of names) {
    const tpls = words[w], costs = tpls.map(t => dtwCosts(t, u)), len = Math.round(tpls.reduce((s, t) => s + t.length, 0) / tpls.length);
    const mid = costs.map(median).sort((a, b) => a - b)[1] ?? 1e9;
    const score = u.map((_, j) => { // second-best sample within 80 ms of this frame
      const c = costs.map(c => { let b = 1e9; for (let k = Math.max(0, j - 8); k <= Math.min(u.length - 1, j + 8); k++) b = Math.min(b, c[k]); return b; }).sort((a, b) => a - b)[1] ?? 1e9;
      return (c / mid + c / scale) / 2;
    });
    let hits = 0;
    for (let j = 0; j < score.length; j++) if (score[j] <= LIMIT) { hits++; j += Math.max(20, Math.round(len * 0.8)); }
    const near = (a, b) => best(dtwCosts(a, pad(b))) / scale;
    const own = Math.max(...tpls.slice(1).map(t => near(tpls[0], t)));
    const other = Math.min(9, ...names.filter(o => o !== w).flatMap(o => words[o].map(b => near(tpls[0], b))));
    out[w] = { hits, best: score.reduce((a, b) => Math.min(a, b), 1e9), clear: other > own * 1.15 };
  }
  return out;
}
/** Cuts a key-word recording down to the word. Returns null when it is too quiet, too short or too long. */
export function makeTemplate(x) {
  const rms = rmsFrames(x), on = voiced(rms), a = on.indexOf(true), b = on.lastIndexOf(true);
  if (a < 0 || pct(rms, 0.95) < 0.008 || b - a < 12 || b - a > 150) return null;
  return mfcc(x.slice(Math.max(0, a - 3) * HOP, Math.min(x.length, (b + 3) * HOP + WIN)));
}

export function wav(x) { // 16-bit mono WAV
  const v = new DataView(new ArrayBuffer(44 + x.length * 2)), str = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF'); v.setUint32(4, 36 + x.length * 2, true); str(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, RATE, true); v.setUint32(28, RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, x.length * 2, true);
  x.forEach((s, i) => v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s)) * 32767, true));
  return v.buffer;
}

// ---------- Microphone ----------
/** Starts recording. onLevel gets a 0–1 loudness for the meter. stop() returns 16 kHz samples and releases the microphone. */
export async function record(onLevel = () => {}) {
  if (!navigator.mediaDevices?.getUserMedia || !window.AudioWorkletNode) throw new Error('This browser can’t record here. Recording needs an up-to-date browser and an https address.');
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: false } })
    .catch(e => { throw new Error(e.name === 'NotAllowedError' ? 'The microphone is blocked. You can allow it in your browser’s settings for this site.' : e.name === 'NotFoundError' ? 'No microphone was found.' : `The microphone could not start (${e.name}).`); });
  const release = () => stream.getTracks().forEach(t => t.stop());
  let ctx;
  try {
    ctx = new AudioContext();
    await ctx.audioWorklet.addModule(new URL('recorder-worklet.js', import.meta.url));
    const chunks = [], node = new AudioWorkletNode(ctx, 'samvaad-recorder', { numberOfOutputs: 0 });
    node.port.onmessage = ({ data }) => { chunks.push(data); let s = 0; for (const v of data) s += v * v; onLevel(Math.min(1, Math.max(0, 1 + 20 * Math.log10(Math.sqrt(s / data.length) + 1e-6) / 60))); };
    ctx.createMediaStreamSource(stream).connect(node);
    await ctx.resume();
    return { async stop() {
      release(); const rate = ctx.sampleRate; await ctx.close();
      const all = new Float32Array(chunks.reduce((n, c) => n + c.length, 0)); let o = 0;
      for (const c of chunks) { all.set(c, o); o += c.length; }
      return resample(all, rate);
    } };
  } catch (e) { release(); ctx?.close(); throw e; }
}
