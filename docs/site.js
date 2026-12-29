// Product page. The explanations, listeners and answer checker shown here are the app's own, not copies.
import { h, raw } from './app/js/ui.js';
import { CONCEPTS, TYPES, TYPE_NAMES, LISTENERS } from './app/js/content.js';
import { startBackground } from './app/js/background.js';
import { SAMPLES } from './samples.js';

const $ = s => document.querySelector(s), idea = id => CONCEPTS.find(c => c.id === id);
const still = matchMedia('(prefers-reduced-motion: reduce)');
startBackground($('.hero canvas'));

// The bar is clear over the dark opening, then frosted.
new IntersectionObserver(([e]) => $('.nav').classList.toggle('over', e.isIntersecting), { rootMargin: '-60px 0px 0px' }).observe($('.hero'));

// ---------- Statement: words light up as you scroll ----------
const fill = $('.fill');
fill.innerHTML = h`${fill.textContent.split(' ').map(w => h`<span>${w}</span> `)}`;

// ---------- Four ways in ----------
const P = idea('pressure'), LINE = { story: 'Two bags, the same books.', analogy: 'Forty students and one door.', steps: 'Share the push over the area.', diagram: 'See where the push lands.' };
const body = { story: x => h`<p>${x}</p>`, analogy: x => h`<p>${x}</p>`, steps: x => h`<ol>${x.map(s => h`<li>${s}</li>`)}</ol>`, diagram: x => h`${raw(x.svg.replace('<svg', '<svg aria-label="Diagram, described below"'))}<p class="cap">${x.caption}</p>` };
$('#kinds').innerHTML = h`${TYPES.map((t, i) => h`<button type="button" data-i="${i}"><b>${TYPE_NAMES[t]}</b><span>${LINE[t]}</span></button>`)}`;
let kind = -1;
function showKind(i) {
  if (i === kind) return;
  kind = i;
  const t = TYPES[i];
  $('#panel').innerHTML = h`<div class="${t}">${body[t](P.explanations[t])}</div>`;
  document.querySelectorAll('#kinds button').forEach((b, j) => b.setAttribute('aria-pressed', i === j));
}
const tour = $('.tour'), room = () => tour.offsetHeight - innerHeight;
$('#kinds').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b) scrollTo({ top: tour.offsetTop + room() * (+b.dataset.i + .5) / TYPES.length, behavior: still.matches ? 'auto' : 'smooth' });
});
function onScroll() {
  const at = (scrollY - tour.offsetTop) / room();
  showKind(Math.min(TYPES.length - 1, Math.max(0, Math.floor(at * TYPES.length))));
  const r = fill.getBoundingClientRect(), done = still.matches ? 1 : (innerHeight * .85 - r.top) / (r.height + innerHeight * .3), words = fill.children;
  for (let i = 0; i < words.length; i++) words[i].classList.toggle('lit', done > i / words.length);
}
addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); onScroll();

// ---------- The real answer checker ----------
const typed = idea('friction').questions.find(q => q.kind === 'typed'), form = $('#try');
$('#try label').textContent = typed.prompt;
$('.samples').innerHTML = h`${SAMPLES.map(s => h`<button type="button">${s.text}</button>`)}`;
const engine = () => Promise.all([import('./app/js/neural.js'), import('./app/js/model.js')]);
new IntersectionObserver(async ([e], o) => {
  if (!e.isIntersecting) return;
  o.disconnect();
  const [, { EVAL: { blind: b } }] = await engine();
  $('#score').textContent = `On ${b.total} test answers it had never seen, it got ${b.right} right and ${b.wrong} wrong, and was not sure about ${b.unsure}. We wrote those ourselves, so expect worse with real students.`;
}, { rootMargin: '600px' }).observe(form);
async function check() {
  const text = $('#ans').value.trim();
  if (!text) return;
  const [n, m] = await engine(), { verdict, p } = n.check(m.MODELS.friction, text);
  form.dataset.verdict = verdict;
  $('.scale i').style.left = `${(verdict === 'unsure' ? Math.min(n.SURE - .03, Math.max(1 - n.SURE + .03, p)) : p) * 100}%`;
  $('.verdict').textContent = { correct: 'That’s right.', incorrect: 'Not quite.', unsure: 'Not sure.' }[verdict];
}
form.addEventListener('submit', e => { e.preventDefault(); check(); });
$('.samples').addEventListener('click', e => { if (e.target.matches('button')) { $('#ans').value = e.target.textContent; check(); } });

// ---------- Listeners ----------
const talks = idea('pressure').listeners;
$('.seg').innerHTML = h`${Object.entries(LISTENERS).map(([k, v]) => h`<button type="button" data-who="${k}">${v}</button>`)}`;
function talk(who) {
  const l = talks[who], n = l.nodes[l.start];
  $('.chat').innerHTML = h`<p class="them">${n.says}</p><p class="me poor">${n.options[0].say}</p><p class="me">${n.options[1].say}</p><p class="need"><b>What they need</b>${l.need}</p>`;
  document.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.who === who));
}
$('.seg').addEventListener('click', e => { if (e.target.dataset.who) talk(e.target.dataset.who); });
talk('skeptic');

$('.wave').innerHTML = h`${Array.from({ length: 48 }, (_, i) => h`<i style="height:${(i > 17 && i < 23) || (i > 36 && i < 40) ? 6 : Math.round(18 + Math.abs(Math.sin(i * .9) * Math.cos(i * .23)) * 82)}%;animation-delay:-${(i * .13).toFixed(2)}s"></i>`)}`;
