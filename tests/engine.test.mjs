import test from 'node:test';
import assert from 'node:assert/strict';
import { BKT, bktStep, masteryOf, priorFromMock, arms, sampleBeta, pickExplanation, pickQuestion } from '../docs/app/js/engine.js';
import { judge, train, features } from '../docs/app/js/classifier.js';
import { check, trainNet, forward, encode, pack } from '../docs/app/js/neural.js';
import { BLIND } from './blind-answers.mjs';
import { MODELS, EVAL } from '../docs/app/js/model.js';
import { TRAINING } from '../tools/training.mjs';
import { CONCEPTS } from '../docs/app/js/content.js';
import { mockRows, rng } from '../docs/app/js/seed.js';
import { TRICKY } from './tricky-answers.mjs';

const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} vs ${b}`);
const at = (id, o) => ({ id, conceptId: 'x', kind: 'choice', isNew: true, rewards: true, ...o });

test('BKT matches a hand calculation', () => {
  // p=.3 right: .27/(.27+.7*.25)=.606742 → +(1-p)*.15 = .665730
  near(bktStep(0.3, true, 0.25), 0.6657303371);
  // p=.3 wrong: .03/(.03+.7*.75)=.054054 → .195946
  near(bktStep(0.3, false, 0.25), 0.1959459459);
});
test('mastery: right raises, wrong lowers, unsure ignored, repeats count less, removal undoes', () => {
  const up = masteryOf([at(1, { correct: true })], 'x').pKnow, down = masteryOf([at(1, { correct: false })], 'x').pKnow;
  assert.ok(up > BKT.prior && down < BKT.prior);
  assert.deepEqual(masteryOf([at(1, { correct: null })], 'x'), { pKnow: BKT.prior, n: 0 });
  assert.ok(masteryOf([at(1, { correct: true, isNew: false })], 'x').pKnow < up);
  assert.equal(masteryOf([at(1, { correct: true }), at(2, { correct: false })].slice(0, 1), 'x').pKnow, up);
});
test('mock prior stays in a cautious range', () => {
  const m = mockRows().attempts;
  for (const c of CONCEPTS) { const p = priorFromMock(m, c.id); assert.ok(p >= 0.15 && p <= 0.5); }
  assert.equal(priorFromMock([], 'x'), BKT.prior);
});
test('Beta sampler has the right mean and spread', () => {
  const r = rng(1), n = 20000; let s = 0, s2 = 0;
  for (let i = 0; i < n; i++) { const x = sampleBeta(3, 7, r); s += x; s2 += x * x; }
  near(s / n, 0.3, 0.01); near(s2 / n - (s / n) ** 2, 21 / 1100, 0.002);
});
test('Thompson sampling starts from mock data, then follows the student', () => {
  const mock = mockRows().attempts, r = rng(2), truth = { story: 0.3, analogy: 0.35, steps: 0.85, diagram: 0.4 };
  const start = arms([], mock);
  assert.ok(Object.values(start).every(a => a.n === 0 && a.ownShare === 0 && Math.abs(a.a + a.b - 4) < 1e-9));
  const log = [], picks = [];
  for (let i = 1; i <= 300; i++) {
    const t = pickExplanation(arms(log, mock), [], r); picks.push(t);
    log.push(at(i, { explanationType: t, correct: r() < truth[t] }));
  }
  assert.ok(picks.slice(-100).filter(t => t === 'steps').length > 75, 'finds the explanation that helps');
  assert.ok(arms(log, mock).steps.ownShare > 0.95);
});
test('only rewarded, judged answers move the arms; corrections nudge; exclusions hold', () => {
  const base = arms([], []), x = o => arms([at(1, { explanationType: 'story', correct: true, ...o })], []).story.mean;
  assert.ok(x({}) > base.story.mean);
  assert.equal(x({ rewards: false }), base.story.mean); assert.equal(x({ correct: null }), base.story.mean);
  assert.ok(arms([], [], { 'helps:story': { effect: 'less' } }).story.mean < base.story.mean);
  for (let i = 0; i < 50; i++) assert.equal(pickExplanation(base, ['story', 'analogy', 'steps']), 'diagram');
});
test('questions: unseen first, typed on request, then least recently seen', () => {
  const qs = CONCEPTS[0].questions.map((q, i) => ({ ...q, id: 'q' + i }));
  assert.equal(pickQuestion(qs, []).question.id, 'q0');
  assert.equal(pickQuestion(qs, [], true).question.kind, 'typed');
  const seen = [3, 1, 0, 2, 4].map((n, i) => ({ id: i + 1, questionId: 'q' + n }));
  assert.deepEqual([pickQuestion(qs, seen).question.id, pickQuestion(qs, seen).isNew], ['q3', false]);
});
test('answer checker: training and test answers never overlap', () => {
  assert.deepEqual(Object.keys(TRAINING), CONCEPTS.map(c => c.id));
  const seen = new Set(Object.values(TRAINING).flatMap(t => [...t.yes, ...t.no]));
  for (const x of [...Object.values(TRAINING).flatMap(t => [...t.testYes, ...t.testNo]), ...BLIND.map(b => b[2]), ...TRICKY.map(b => b[2])]) assert.ok(!seen.has(x), x);
});
test('answer checker: few confident mistakes, and the network earns its place on blind answers', () => {
  const score = (set, f) => { const o = { right: 0, wrong: 0, unsure: 0 }; for (const [id, y, x] of set) { const v = f(MODELS[id], x).verdict; o[v === 'unsure' ? v : (v === 'correct') === !!y ? 'right' : 'wrong']++; } return o; };
  const both = score(BLIND, check), simple = score(BLIND, (m, x) => judge(m.lr, x));
  assert.ok(both.right > simple.right && both.wrong <= 2, JSON.stringify({ both, simple }));
  assert.equal(both.right, EVAL.blind.right, 'numbers shown in the app are the real ones');
  assert.ok(score(TRICKY, check).wrong <= 3);
});
test('shipped word model matches the training script', () => {
  const t = TRAINING.complexity;
  assert.deepEqual(train([...t.yes.map(x => [x, 1]), ...t.no.map(x => [x, 0])]), MODELS.complexity.lr);
});
test('neural network: backpropagation can learn XOR, which a linear model cannot; packing barely changes it', () => {
  const rows = [['apple', 1], ['banana', 1], ['apple banana', 0], ['grape', 0]], many = Array(40).fill(rows).flat();
  const net = trainNet(many, rng(5), { epochs: 60, drop: 0 });
  for (const [x, y] of rows) assert.equal(forward(net, encode(x)).p > 0.5, !!y, x);
  const model = { lr: { b: 0, w: {} }, nets: [pack(net)] };
  for (const [x] of rows) near(check(model, x).p, (0.5 + forward(net, encode(x)).p) / 2, 0.03);
});
const NOT_ENGLISH = { Hindi: 'ऊँट के पैर चौड़े होते हैं इसलिए दबाव कम होता है', Tamil: 'ஒட்டகத்தின் பாதங்கள் அகலமானவை', Bengali: 'উটের পা চওড়া', Telugu: 'ఒంటె పాదాలు వెడల్పుగా ఉంటాయి', Kannada: 'ಒಂಟೆಯ ಪಾದಗಳು ಅಗಲ', Malayalam: 'ഒട്ടകത്തിന്റെ പാദങ്ങൾ', Gujarati: 'ઊંટના પગ પહોળા', Punjabi: 'ਊਠ ਦੇ ਪੈਰ ਚੌੜੇ', Marathi: 'उंटाचे पाय रुंद असतात', Odia: 'ଓଟର ପାଦ ଚଉଡ଼ା', Urdu: 'اونٹ کے پاؤں چوڑے ہوتے ہیں', Arabic: 'أقدام الجمل عريضة', Chinese: '骆驼的脚很宽', Japanese: 'ラクダの足は広い', Korean: '낙타의 발은 넓다', Russian: 'у верблюда широкие ступни', French: 'les pattes du chameau sont larges', Spanish: 'las patas del camello son anchas', German: 'die Füße des Kamels sind breit', Swahili: 'miguu ya ngamia ni mipana', Hinglish: 'oont ke pair bade hote hain isliye dabav kam hai' };
test('21 other languages: always "not sure", never marked wrong or right', () => {
  for (const [lang, x] of Object.entries(NOT_ENGLISH)) for (const [id, m] of Object.entries(MODELS)) assert.equal(check(m, x).verdict, 'unsure', `${lang} on ${id}`);
});
test('odd answers never crash or count: empty, emoji, numbers, code, very long, control characters, moods', () => {
  for (const x of ['', ' ', '???', 'i dont know', 'idk lol', 'asdf qwer', 'constructor toString __proto__', '😀😡😭', '42', '<script>alert(1)</script>', '\0\u202e', 'this is boring', 'i am so angry', 'i hate this', 'i am sad and tired', 'z'.repeat(400), 'aaa '.repeat(100)])
    for (const [id, m] of Object.entries(MODELS)) { const r = check(m, x); assert.ok(Number.isFinite(r.p)); assert.equal(r.verdict, 'unsure', `${x.slice(0, 30)} on ${id}`); }
});
test('spelling slips are forgiven, negation is marked', () => {
  assert.ok(features('the presure', new Set(['pressur'])).set.has('pressur'));
  assert.ok(features('it does not reduce').set.has('not_reduc'));
});
