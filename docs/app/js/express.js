// Express: explain an idea to three listeners with branching replies, then reflect.
import { h, S, concept, save, say, icon, plural } from './ui.js';
import { LISTENERS } from './content.js';

const ABOUT = { child: 'About seven years old. Asks “why?” a lot.', skeptic: 'Polite, but wants reasons before agreeing.', friend: 'In your class, trying hard, and stuck.' };

let picked = null;
export function expressPage() {
  const recent = S.speaking_sessions.at(-1)?.conceptId ?? S.attempts.at(-1)?.conceptId, c = concept(picked ?? recent) ?? S.concepts[0];
  const times = f => { const n = S.speaking_sessions.filter(s => s.conceptId === c.id && f(s)).length; return n ? `Done ${plural(n, 'time')}` : 'Not tried yet'; };
  const way = (href, ic, title, about, n) => h`<a class="idea way" href="${href}">${icon(ic)}<h3>${title}</h3><p>${about}</p><p class="small mute">${n}</p></a>`;
  return h`<div class="page"><header><h1 tabindex="-1">Express</h1><p>Say an idea aloud, or explain it to someone who sees it differently.</p></header>
  <section><h2 id="which">Pick an idea</h2><div class="chips" role="group" aria-labelledby="which">${S.concepts.map(x => h`<button data-do="pickIdea" data-arg="${x.id}" aria-pressed="${x === c}">${x.title}</button>`)}</div></section>
  <section><h2>Explain “${c.title.toLowerCase()}”</h2><div class="grid four">${way(`#/speak/${c.id}`, 'speak', 'Say it aloud', 'Practise on your own and hear how it sounded.', times(s => s.kind === 'speak'))}
    ${Object.entries(LISTENERS).map(([k, v]) => way(`#/listen/${c.id}/${k}`, k, v, ABOUT[k], times(s => s.listener === k)))}</div></section></div>`;
}

export const listenerPicker = c => h`<div class="page narrow"><header><p class="eyebrow"><a href="#/express">Express</a></p><h1 tabindex="-1">Who will you explain ${c.title.toLowerCase()} to?</h1></header>
  <ul class="list">${Object.entries(LISTENERS).map(([k, v]) => h`<li><div><h3><a href="#/listen/${c.id}/${k}">${v}</a></h3><p>${ABOUT[k]}</p></div></li>`)}</ul></div>`;

let P = null;
export const leavePerspective = () => { P = null; };
export function listenPage(id, who) {
  const c = concept(id);
  if (!c) return null;
  if (!who) return listenerPicker(c);
  const l = c.listeners[who];
  if (!l) return null;
  if (P?.id !== id || P?.who !== who) P = { id, who, step: 'write', text: '', node: l.start, log: [], choices: null };
  const head = h`<header><p class="eyebrow"><a href="#/express">Express</a> · ${c.title}</p><h1 tabindex="-1">${LISTENERS[who]}</h1><p>${ABOUT[who]}</p></header>`;
  return h`<div class="page narrow">${head}${{ write, talk, reflect, done }[P.step](c, l)}</div>`;
}
const them = t => h`<div class="bubble"><small>${LISTENERS[P.who]}</small>${t}</div>`;
const me = t => h`<div class="bubble me"><small>You</small>${t}</div>`;
const earlier = () => S.speaking_sessions.filter(s => s.kind === 'perspective' && s.conceptId === P.id && s.listener !== P.who);

const write = (c, l) => h`${them(l.nodes[l.start].says)}
  <form class="card" data-submit="perspText"><h2 id="wt" tabindex="-1" data-focus>How would you explain it to them?</h2><p class="mute">Change your words to suit this person.</p>
    ${earlier().slice(-2).map(s => h`<details><summary>What you told the ${s.listenerName.toLowerCase()}</summary><p>${s.text}</p></details>`)}
    <textarea name="t" aria-labelledby="wt" required maxlength="2000">${P.text}</textarea><div class="row"><button class="primary">Continue</button></div>
    <p class="small mute">Your words are saved on this device for you to compare. Nobody marks them, and the listener’s replies below were written in advance: they don’t react to what you type here.</p></form>`;

function talk(c, l) {
  const n = l.nodes[P.node];
  P.choices ??= n.options.map(o => [Math.random(), o]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  return h`${P.log.map(x => x.me ? me(x.t) : them(x.t))}${!P.first && them(n.says)}
    ${n.options.length ? h`<section class="card"><h2 tabindex="-1" data-focus>${P.choices.length > 1 ? 'Which reply suits them?' : 'They need something else. Try this:'}</h2><div class="replies">${P.choices.map((o, i) => h`<button data-do="perspSay" data-arg="${i}">${o.say}</button>`)}</div></section>`
      : h`<button class="primary" data-do="perspReflect" data-focus>Look back on the talk</button>`}`;
}
const reflect = () => h`<form class="card" data-submit="perspDone"><h2 tabindex="-1" data-focus>Look back</h2>
  <div class="field"><label for="need">What did this listener need from you?</label><textarea id="need" name="need" required maxlength="1000"></textarea></div>
  <div class="field"><label for="again">Your first explanation. What would you change now?</label><textarea id="again" name="again" maxlength="2000">${P.text}</textarea></div>
  <button class="primary">Finish</button></form>`;
const done = (c, l) => { const next = Object.keys(LISTENERS).find(k => k !== P.who && !S.speaking_sessions.some(s => s.kind === 'perspective' && s.conceptId === P.id && s.listener === k));
  return h`<section class="card"><h2 tabindex="-1" data-focus>What they needed</h2><p class="eyebrow">You wrote</p><p>${P.saved.need}</p><p class="eyebrow">What the author had in mind</p><p>${l.need}</p><p class="small mute">These may differ, and yours may be just as good.</p></section>
  <div class="row">${next && h`<a class="btn primary" href="#/listen/${c.id}/${next}">Now try the ${LISTENERS[next].toLowerCase()}</a>`}<a class="btn" href="#/express">Back to Express</a></div>`; };

export const expressActions = {
  pickIdea(id) { picked = id; return true; },
  perspText(form) { P.text = new FormData(form).get('t').trim(); if (!P.text) return false; P.log.push({ t: concept(P.id).listeners[P.who].nodes[P.node].says }, { me: 1, t: P.text }); P.step = 'talk'; P.first = true; return true; },
  perspSay(i) {
    const nodes = concept(P.id).listeners[P.who].nodes, o = P.choices[+i];
    if (!P.first) P.log.push({ t: nodes[P.node].says });
    P.first = false; P.log.push({ me: 1, t: o.say }); P.node = o.to; P.choices = null; say(nodes[o.to].says); return true;
  },
  perspReflect() { P.step = 'reflect'; return true; },
  async perspDone(form) {
    const f = new FormData(form);
    const here = P, saved = await save('speaking_sessions', { kind: 'perspective', conceptId: P.id, listener: P.who, listenerName: LISTENERS[P.who], text: P.text, revised: f.get('again').trim(), need: f.get('need').trim(), path: P.log.filter(x => x.me).slice(1).map(x => x.t) });
    if (P !== here) return;
    P.saved = saved; P.step = 'done'; return true;
  },
};
