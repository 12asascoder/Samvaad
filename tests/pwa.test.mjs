import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { EVAL } from '../docs/app/js/model.js';
import { MODELS } from '../docs/app/js/model.js';
import { check } from '../docs/app/js/neural.js';
import { SAMPLES } from '../docs/samples.js';
import { CONCEPTS } from '../docs/app/js/content.js';
const docs = path.resolve(import.meta.dirname, '../docs/app'), read = f => readFileSync(path.join(docs, f), 'utf8');
const files = readdirSync(docs, { recursive: true }).filter(f => statSync(path.join(docs, f)).isFile() && !path.basename(f).startsWith('.'));

test('service worker caches every shipped file (run tools/build.mjs if this fails)', () => {
  const list = JSON.parse(read('sw.js').match(/^const FILES = (.*);$/m)[1]);
  assert.deepEqual(list.filter(f => f !== './').sort(), files.filter(f => f !== 'sw.js').sort());
  assert.match(read('sw.js'), /VERSION = '[0-9a-f]{12}'/);
});
test('no outside addresses, no root-absolute paths, no tracking or AI services', () => {
  for (const f of files.filter(f => /\.(js|html|css|webmanifest)$/.test(f))) {
    const s = read(f);
    assert.ok(!/https?:\/\/(?!www\.w3\.org)/.test(s), `${f} has an outside address`);
    assert.ok(!/(src|href)="\/|from '\/|url\(\/|import\('\//.test(s), `${f} has an absolute path`);
    assert.ok(!/sendBeacon|XMLHttpRequest|WebSocket|posthog|gtag|SpeechRecognition/i.test(s), f);
    if (f !== 'sw.js') assert.ok(!/\bfetch\(/.test(s), `${f} makes network calls`);
  }
});
test('TEACHER_FACTS.md lists every fact', () => {
  const md = readFileSync(path.join(docs, '../../TEACHER_FACTS.md'), 'utf8');
  for (const c of CONCEPTS) for (const f of c.facts) assert.ok(md.includes(f), f);
});
test('README numbers match the shipped model, and its images exist', () => {
  const root = path.join(docs, '../..'), md = readFileSync(path.join(root, 'README.md'), 'utf8'), n = o => `${o.wrong} | ${o.unsure} |`;
  assert.ok(md.includes(`blind set of ${EVAL.blind.total} | **${EVAL.blind.right}** | ${n(EVAL.blind)}`));
  for (const o of [EVAL.blindSimple, EVAL.cv.combined, EVAL.tricky]) assert.ok(md.includes(`| ${o.right} | ${n(o)}`), JSON.stringify(o));
  for (const [, f] of md.matchAll(/(\.github\/readme\/[\w.]+)/g)) assert.ok(statSync(path.join(root, f)).size > 0, f);
});
test('product page: only relative links (plus the source code), every target exists, sample answers get the promised verdicts', () => {
  const site = path.join(docs, '..'), html = readFileSync(path.join(site, 'index.html'), 'utf8'), rest = ['site.js', 'site.css', 'samples.js'].map(f => readFileSync(path.join(site, f), 'utf8')).join('');
  assert.deepEqual([...(html + rest).matchAll(/https?:\/\/[^"' )]+/g)].map(m => m[0]).filter(u => !u.includes('www.w3.org')), ['https://github.com/12asascoder/Samvaad']);
  assert.match(html, /connect-src 'self'/);
  for (const [, u] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (u.startsWith('http')) continue;
    assert.ok(!u.startsWith('/'), u);
    if (u.startsWith('#')) assert.ok(html.includes(`id="${u.slice(1)}"`), u); else assert.ok(statSync(path.join(site, u.split('#')[0])), u);
  }
  for (const s of SAMPLES) assert.equal(check(MODELS.tcp, s.text).verdict, s.verdict, s.text);
});
