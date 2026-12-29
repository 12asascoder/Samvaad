// Product page. The explanations, listeners and answer checker shown here are the app's own, not copies.
import { h, raw, curly } from './app/js/ui.js';
import { CONCEPTS, TYPES, TYPE_NAMES } from './app/js/content.js';
import { startBackground } from './app/js/background.js';
import { SAMPLES } from './samples.js';

const $ = s => document.querySelector(s), idea = id => CONCEPTS.find(c => c.id === id);
const still = matchMedia('(prefers-reduced-motion: reduce)');
startBackground($('.hero canvas'));

// ---------- The doors: four ways in. Scroll, one opens, and you walk through it ----------
const clamp = x => Math.min(1, Math.max(0, x)), between = (p, a, b) => { const t = clamp((p - a) / (b - a)); return t * t * (3 - 2 * t); };
const hero = $('.hero'), gate = $('.gate'), world = $('.world'), MINE = 1; // the door you go through
world.innerHTML = h`${TYPES.map((t, i) => h`<div class="door" style="--n:${i - 1.5}"><i class="light"></i><i class="spill"></i><div class="leaf"><span>${TYPE_NAMES[t]}</span></div></div>`)}`;
const doors = [...world.children], DEPTH = 1100; // DEPTH matches the perspective in site.css
function walk() {
  const p = still.matches ? 0 : clamp((scrollY - hero.offsetTop) / (hero.offsetHeight - innerHeight || 1)), go = between(p, .3, .92), d = doors[MINE];
  const W = gate.clientWidth, H = gate.clientHeight, x = world.offsetLeft + d.offsetLeft + d.offsetWidth / 2 - W / 2, y = world.offsetTop + d.offsetTop + d.offsetHeight / 2 - H / 2;
  const fills = 1.25 * Math.max(W / d.offsetWidth, H / d.offsetHeight), size = fills ** go; // the door grows at a steady rate until it is the whole view
  world.style.transform = `translate3d(${-x * between(p, .2, .6)}px, ${-y * between(p, .1, .55)}px, ${DEPTH * (1 - 1 / size)}px)`;
  doors.forEach((el, i) => {
    const open = i === MINE ? .1 + .9 * between(p, .08, .55) : .1 + .16 * between(p, .05, .35);
    el.style.setProperty('--turn', `${-112 * open}deg`); el.style.setProperty('--open', open);
  });
  const hello = 1 - between(p, .04, .24);
  $('.hello').style.opacity = hello; $('.hello').style.visibility = hello > .01 ? '' : 'hidden';
  $('.dawn').style.opacity = between(p, .74, .95);
  $('.nav').classList.toggle('over', scrollY < hero.offsetTop + hero.offsetHeight - 60 && p < .56); // clear over the dark, then frosted
}
if (!still.matches) gate.addEventListener('pointermove', e => { $('.hall').style.transform = `rotateY(${(e.clientX / innerWidth - .5) * 7}deg) rotateX(${(.5 - e.clientY / innerHeight) * 4}deg)`; });

// ---------- Statement: words light up as you scroll ----------
const fill = $('.fill');
fill.innerHTML = h`${fill.textContent.split(' ').map(w => h`<span>${w}</span> `)}`;

// ---------- Four ways in ----------
const P = idea('deadlock'), LINE = { story: 'One book, one set of papers.', analogy: 'Four cars at a crossroads.', steps: 'The four conditions.', diagram: 'Follow the arrows round.' };
const body = { story: x => h`<p>${curly(x)}</p>`, analogy: x => h`<p>${curly(x)}</p>`, steps: x => h`<ol>${x.map(s => h`<li>${s}</li>`)}</ol>`, diagram: x => h`${raw(x.svg.replace('<svg', '<svg aria-label="Diagram, described below"'))}<p class="cap">${x.caption}</p>` };
$('#kinds').innerHTML = h`${TYPES.map((t, i) => h`<button type="button" data-i="${i}"><b>${TYPE_NAMES[t]}</b><span>${LINE[t]}</span></button>`)}`;
// Four faces of one block, which turns as you scroll.
$('.block').innerHTML = h`${TYPES.map((t, i) => h`<div class="face ${t}" style="--i:${i}"><div>${body[t](P.explanations[t])}</div></div>`)}`;
const faces = [...$('.block').children];
let kind = -1;
function turn(at) {
  const x = Math.min(TYPES.length - 1.001, Math.max(0, at * TYPES.length - .5)), pos = Math.floor(x) + between(x % 1, .28, .72), i = Math.round(pos);
  $('.block').style.setProperty('--pos', still.matches ? i : pos); $('.block').style.setProperty('--away', still.matches ? 0 : Math.sin(Math.PI * (pos % 1)));
  faces.forEach((f, j) => { const off = Math.abs(j - pos); f.style.visibility = off < .999 ? '' : 'hidden'; f.style.setProperty('--shade', still.matches ? 0 : Math.min(1, off) * .3); });
  if (i === kind) return;
  kind = i;
  faces.forEach((f, j) => { f.inert = j !== i; });
  document.querySelectorAll('#kinds button').forEach((b, j) => b.setAttribute('aria-pressed', i === j));
}
const tour = $('.tour'), room = () => tour.offsetHeight - innerHeight;
$('#kinds').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b) scrollTo({ top: tour.offsetTop + room() * (+b.dataset.i + .5) / TYPES.length, behavior: still.matches ? 'auto' : 'smooth' });
});
function onScroll() {
  walk(); turn((scrollY - tour.offsetTop) / room());
  const r = fill.getBoundingClientRect(), done = still.matches ? 1 : (innerHeight * .85 - r.top) / (r.height + innerHeight * .3), words = fill.children;
  for (let i = 0; i < words.length; i++) words[i].classList.toggle('lit', done > i / words.length);
}
let queued = false;
addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; onScroll(); }); } }, { passive: true }); addEventListener('resize', onScroll); onScroll();

$('.topics').innerHTML = h`${CONCEPTS.map(c => h`<li><a href="app/#/learn/${c.id}"><span>${c.area}</span>${c.title}</a></li>`)}`;

// ---------- The real answer checker ----------
const typed = idea('tcp').questions.find(q => q.kind === 'typed'), form = $('#try');
$('#try label').textContent = typed.prompt;
$('.samples').innerHTML = h`${SAMPLES.map(s => h`<button type="button">${s.text}</button>`)}`;
const engine = () => Promise.all([import('./app/js/neural.js'), import('./app/js/model.js')]);
new IntersectionObserver(async ([e], o) => {
  if (!e.isIntersecting) return;
  o.disconnect();
  const [, { EVAL: { blind: b } }] = await engine();
  $('#score').textContent = `On ${b.total} test answers kept out of its training, it got ${b.right} right and ${b.wrong} wrong, and was not sure about ${b.unsure}. We wrote those ourselves, so expect worse with real students.`;
}, { rootMargin: '600px' }).observe(form);
async function check() {
  const text = $('#ans').value.trim();
  if (!text) return;
  delete form.dataset.verdict; $('.verdict').textContent = 'Checking…'; // the first check may still be downloading the model
  const [n, m] = await engine(), { verdict, p } = n.check(m.MODELS.tcp, text);
  form.dataset.verdict = verdict;
  $('.scale i').style.left = `${(verdict === 'unsure' ? Math.min(n.SURE - .03, Math.max(1 - n.SURE + .03, p)) : p) * 100}%`;
  $('.verdict').textContent = { correct: 'That’s right.', incorrect: 'Not quite.', unsure: 'Not sure.' }[verdict];
}
form.addEventListener('submit', e => { e.preventDefault(); check(); });
$('.samples').addEventListener('click', e => { if (e.target.matches('button')) { $('#ans').value = e.target.textContent; check(); } });

// ---------- Listeners ----------
const talks = idea('deadlock').listeners;
const SHORT = { examiner: 'Viva', interviewer: 'Technical', hr: 'HR' };
$('.seg').innerHTML = h`${Object.entries(SHORT).map(([k, v]) => h`<button type="button" data-who="${k}">${v}</button>`)}`;
function talk(who) {
  const l = talks[who], n = l.nodes[l.start];
  $('.chat').innerHTML = h`<p class="them">${n.says}</p><p class="me poor">${n.options[0].say}</p><p class="me">${n.options[1].say}</p><p class="need"><b>What they need</b>${l.need}</p>`;
  document.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.who === who));
}
$('.seg').addEventListener('click', e => { if (e.target.dataset.who) talk(e.target.dataset.who); });
talk('interviewer');

$('.wave').innerHTML = h`${Array.from({ length: 48 }, (_, i) => h`<i style="height:${(i > 17 && i < 23) || (i > 36 && i < 40) ? 6 : Math.round(18 + Math.abs(Math.sin(i * .9) * Math.cos(i * .23)) * 82)}%;animation-delay:-${(i * .13).toFixed(2)}s"></i>`)}`;
