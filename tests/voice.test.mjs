import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { RATE, measure, fft, mfcc, dtwCosts, makeTemplate, spot, resample, wav } from '../docs/app/js/voice.js';
import { rng } from '../docs/app/js/seed.js';

const r = rng(3), noise = (s, a = 0.001) => Float32Array.from({ length: s * RATE }, () => (r() - 0.5) * a);
const tone = (s, f = 220, a = 0.3) => Float32Array.from({ length: s * RATE }, (_, i) => a * Math.sin(2 * Math.PI * f * i / RATE));
const join = (...p) => { const o = new Float32Array(p.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of p) { o.set(x, i); i += x.length; } return o; };
const near = (a, b, e) => assert.ok(Math.abs(a - b) <= e, `${a} vs ${b}`);

test('speaking time, pauses and volume match a known signal', () => {
  const m = measure(join(noise(1), tone(1), noise(0.5), tone(2), noise(0.2), tone(1), noise(1.2), tone(1), noise(1)));
  near(m.total, 8.9, 0.01); near(m.speaking, 5, 0.2); assert.equal(m.pauses, 2, 'the 0.2 s gap is not a pause'); near(m.longestPause, 1.2, 0.06);
  near(m.volume, 20 * Math.log10(0.3 / Math.SQRT2), 0.6);
});
test('talk without any silence still counts as talk; silence does not', () => {
  near(measure(tone(2)).speaking, 2, 0.05);
  assert.equal(measure(noise(2)).speaking, 0); assert.equal(measure(new Float32Array(0)).speaking, 0);
});
test('FFT puts a pure tone in the right bin', () => {
  const re = Float32Array.from({ length: 512 }, (_, i) => Math.cos(2 * Math.PI * 40 * i / 512)), im = new Float32Array(512); fft(re, im);
  const p = Array.from({ length: 256 }, (_, k) => Math.hypot(re[k], im[k])); assert.equal(p.indexOf(Math.max(...p)), 40); near(p[40], 256, 0.01);
});
test('resampling keeps length and pitch', () => {
  const x = Float32Array.from({ length: 48000 }, (_, i) => Math.sin(2 * Math.PI * 440 * i / 48000)), y = resample(x, 48000);
  assert.equal(y.length, 16000); let c = 0; for (let i = 1; i < y.length; i++) if (y[i - 1] < 0 && y[i] >= 0) c++; near(c, 440, 1);
  assert.ok(Math.abs(resample(x, 44100).length - 17415) <= 1);
});
test('MFCC ignores loudness; DTW finds the template and tolerates speed', () => {
  const word = join(tone(0.2, 300), tone(0.2, 1200), tone(0.2, 600)), slow = join(tone(0.3, 300), tone(0.3, 1200), tone(0.3, 600));
  const a = mfcc(word), b = mfcc(word.map(v => v * 0.2)); near(a[20][0], b[20][0], 0.01);
  const min = u => Math.min(...dtwCosts(a, mfcc(u)));
  assert.ok(min(join(noise(0.5), slow, noise(0.5))) < 0.5 * min(join(noise(0.5), tone(0.9, 2500), noise(0.5))));
});
test('bad samples are refused', () => { assert.equal(makeTemplate(noise(2)), null); assert.equal(makeTemplate(tone(2.2)), null); });
test('WAV header', () => { const b = Buffer.from(wav(tone(1))); assert.equal(b.toString('latin1', 0, 4) + b.toString('latin1', 8, 12), 'RIFFWAVE'); assert.equal(b.length, 44 + 32000); });

test('key words are found in real (synthetic-voice) speech', { skip: process.platform !== 'darwin' && 'needs the macOS "say" command' }, () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'say-'));
  const say = (text, rate) => { const f = path.join(dir, 'a.wav'); execFileSync('say', ['-v', 'Samantha', '-r', rate, '-o', f, '--data-format=LEI16@16000', text]); const b = readFileSync(f), o = b.indexOf('data') + 8; return Float32Array.from({ length: (b.length - o) >> 1 }, (_, i) => b.readInt16LE(o + i * 2) / 32768); };
  const words = Object.fromEntries(['pressure', 'force', 'surface'].map(w => [w, [150, 175, 200].map(v => makeTemplate(say(w, v)))]));
  const yes = spot(say('The force is the same. The surface is small. So we get more pressure.', 170), words), no = spot(say('My brother went to the market and bought seven green mangoes.', 170), words);
  rmSync(dir, { recursive: true });
  assert.ok(Object.values(yes).filter(x => x.hits).length >= 2, JSON.stringify(yes)); assert.equal(Object.values(no).filter(x => x.hits).length, 0, JSON.stringify(no));
});
