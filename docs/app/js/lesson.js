// Learn: the concept list and the explain → "How does this sound?" → question loop.
import { h, raw, curly, S, $, thumb, concept, mastery, saveMastery, save, readAloud, stopReading, say } from './ui.js';
import { TYPES, TYPE_NAMES } from './content.js';
import { arms, pickExplanation, pickQuestion, masteryLabel } from './engine.js';
import { check } from './neural.js';
import { MODELS } from './model.js';
import { dayPart } from './agent.js';

export const FEEDBACK = { sense: 'Makes sense', hard: 'Too hard', easy: 'Too easy', another: 'Explain it another way' };
export const masteryView = id => { const m = mastery(id), p = Math.round(m.pKnow * 100); return h`<div class="small">${masteryLabel(m)}${m.n ? h` · est. ${p}%` : ''}<div class="meter" aria-hidden="true"><i style="width:${m.n ? p : 0}%"></i></div></div>`; };

export const learnPage = () => h`<div class="page"><header><h1 tabindex="-1">Learn</h1><p>Ten ideas from core computer science, for exams, technical rounds and interviews.</p></header>
  <div class="grid">${S.concepts.map(c => h`<a class="idea" href="#/learn/${c.id}">${thumb(c)}<p class="eyebrow">${c.area}</p><h3>${c.title}</h3>${masteryView(c.id)}</a>`)}</div></div>`;

let L = null;
const mine = () => arms(S.attempts, S.mock.attempts, S.student?.corrections);

function show(type, by) {
  stopReading();
  const map = mine();
  L.type = type ?? pickExplanation(map, L.seen.slice(-3)); // never the one just shown; all four before any repeat
  L.by = by ?? 'samvaad';
  const a = map[L.type], share = Math.round(a.ownShare * 100);
  L.why = by ? 'You chose this one.' : a.n
    ? `Chosen by weighing what has helped so far: ${a.wins} of ${a.n} new questions right after this kind of explanation. About ${share}% of this estimate comes from your answers and the rest from made-up example students. Some chance is mixed in so that every kind gets tried.`
    : 'I have no answers of yours for this kind yet, so this is partly a guess (based on made-up example students) and partly chance.';
  if (!L.seen.includes(L.type)) L.seen.push(L.type); else L.seen = [...L.seen.filter(t => t !== L.type), L.type];
  L.stage = 'explain'; L.pending = true; L.t0 = Date.now();
}
export function lessonPage(id) {
  const c = concept(id);
  if (!c) return null;
  if (L?.id !== id) { L = { id, seen: [], note: '' }; show(); }
  const top = h`<p class="eyebrow"><a href="#/learn">Learn</a> · ${c.area}</p>`;
  return h`<div class="page narrow"><header>${top}<h1>${c.title}</h1></header>${L.stage === 'explain' ? explain(c) : L.stage === 'ask' ? ask() : result(c)}</div>`;
}
export const leaveLesson = () => { stopReading(); L = null; };

const bodyOf = (type, b) => type === 'steps' ? h`<ol>${b.map(s => h`<li>${s}</li>`)}</ol>`
  : type === 'diagram' ? h`<figure>${raw(b.svg.replace('<svg', '<svg aria-label="Diagram, described below"'))}<figcaption>${b.caption}</figcaption></figure>` : h`<p>${curly(b)}</p>`;
const textOf = (type, b) => type === 'steps' ? b.join(' ') : type === 'diagram' ? b.caption : b;

const explain = c => h`${L.note && h`<div class="card"><p class="eyebrow">In one line</p><p class="prose">${c.idea}</p></div>`}
  <div class="seg" role="group" aria-label="Choose a kind of explanation">${TYPES.map(t => h`<button data-do="chooseType" data-arg="${t}" aria-pressed="${t === L.type}">${TYPE_NAMES[t]}</button>`)}</div>
  <article class="card read"><h2 class="eyebrow" tabindex="-1" data-focus>${TYPE_NAMES[L.type]}</h2><div class="prose">${bodyOf(L.type, c.explanations[L.type])}</div>
    <div class="row"><button data-do="read">Read aloud</button><span id="read-note" class="small mute" role="status"></span></div>
    <details><summary>Why this explanation?</summary><p class="small">${L.why}</p></details></article>
  <section class="react" aria-labelledby="q-sound"><h2 id="q-sound">How does this sound?</h2><div class="cells">${Object.entries(FEEDBACK).map(([k, v]) => h`<button data-do="feedback" data-arg="${k}">${v}</button>`)}</div></section>`;

const ask = () => h`<form class="card" data-submit="answer"><p class="eyebrow">${L.isNew ? 'A new situation' : 'You have seen this one before'}</p>
  ${L.q.kind === 'choice' ? h`<fieldset><legend><h2 tabindex="-1" data-focus>${L.q.prompt}</h2></legend>${L.q.options.map((o, i) => h`<label class="opt"><input type="radio" name="a" value="${i}" required><span>${o}</span></label>`)}</fieldset>`
    : h`<h2 tabindex="-1" data-focus id="qt">${L.q.prompt}</h2><textarea name="a" aria-labelledby="qt" aria-describedby="ah" required maxlength="400"></textarea><p id="ah" class="small mute">One or two sentences in English. A small neural network on this device checks it. It can be wrong, and it says “not sure” when it can’t tell.</p>`}
  <button class="primary">Check my answer</button> <button type="button" class="link" data-do="backToExplain">Show the explanation again</button></form>`;

const VERDICT = { true: ['yes', 'That’s right.'], false: ['no', 'Not quite.'], null: ['', 'Not sure.'] };
function result(c) {
  const r = L.result, [cls, words] = VERDICT[r.correct], typed = L.q.kind === 'typed';
  return h`<section class="card"><h2 class="verdict ${cls}" tabindex="-1" data-focus>${r.disputed ? 'Thanks for telling me.' : words}</h2>
    <p class="mute">${L.q.prompt}</p><p>You answered: ${typed ? r.answer : L.q.options[r.answer]}</p>
    ${r.disputed ? h`<p>That verdict no longer counts towards anything I think I know about you.</p>` : r.correct === null && h`<p>I can’t tell whether your answer is right, so it doesn’t count for or against you. Compare it with this one:</p>`}
    ${!typed && !r.correct && h`<p>Best answer: ${L.q.options[L.q.answer]}</p>`}
    <p>${typed ? h`One good answer: ${L.q.model}` : L.q.why}</p>
    ${typed && r.correct !== null && h`<button class="link" data-do="dispute">The checker got this wrong</button>`}
    <p class="small mute">Estimated mastery: ${Math.round(L.before * 100)}% → ${Math.round(mastery(c.id).pKnow * 100)}%. An estimate, not a grade.</p></section>
  <div class="row"><button class="primary" data-do="nextQuestion">Another question</button><button data-do="another">Explain it another way</button><a class="btn" href="#/speak/${c.id}">Practise saying it</a><a class="btn" href="#/home">Stop here</a></div>`;
}
function question(preferTyped) {
  stopReading();
  const { question: q, isNew } = pickQuestion(concept(L.id).questions, S.attempts, preferTyped);
  Object.assign(L, { q, isNew, stage: 'ask', t0: Date.now() });
}
// Time taken is only useful if the student was there: longer than 10 minutes is stored as unknown.
const elapsed = () => { const ms = Date.now() - L.t0; return ms > 600000 ? null : ms; };

export const lessonActions = {
  read: () => readAloud(textOf(L.type, concept(L.id).explanations[L.type]), $('#read-note')),
  async feedback(k) {
    const here = L;
    await save('feedback', { conceptId: L.id, explanationType: L.type, chosenBy: L.by, answer: k, ms: elapsed() });
    if (L !== here) return; // the student left while this was being saved
    L.note = k === 'hard';
    if (k === 'sense' || k === 'easy') question(k === 'easy'); else show();
    return true;
  },
  chooseType(t) { L.note = ''; show(t, 'student'); return true; },
  another() { L.note = ''; show(); return true; },
  backToExplain() { L.stage = 'explain'; L.t0 = Date.now(); return true; },
  nextQuestion() { question(); return true; },
  async answer(form) {
    const val = new FormData(form).get('a').trim();
    if (!val) return false;
    const typed = L.q.kind === 'typed';
    const verdict = typed ? check(MODELS[L.id], val).verdict : null;
    const correct = typed ? { correct: true, incorrect: false, unsure: null }[verdict] : +val === L.q.answer;
    const here = L, id = L.id;
    L.before = mastery(id).pKnow;
    const result = await save('attempts', { conceptId: L.id, questionId: L.q.id, kind: L.q.kind, answer: typed ? val : +val, correct, isNew: L.isNew,
      explanationType: L.type, chosenBy: L.by, rewards: L.pending && L.isNew, ms: elapsed(), dayPart: dayPart(Date.now()) });
    await saveMastery(id);
    if (L !== here) return;
    L.result = result;
    if (L.isNew && correct !== null) L.pending = false;
    L.stage = 'result'; say(VERDICT[correct][1]);
    return true;
  },
  async dispute() {
    const here = L, id = L.id, result = await save('attempts', { ...L.result, correct: null, disputed: true });
    await saveMastery(id);
    if (L !== here) return;
    L.result = result;
    return true;
  },
};
