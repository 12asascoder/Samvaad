// The personal agent's reasoning. Pure functions over stored data: no DOM, no database, no network.
import { TYPES, TYPE_NAMES } from './content.js';
import { masteryLabel } from './engine.js';

export const dayPart = t => { const x = new Date(t).getHours(); return x < 5 ? 'night' : x < 12 ? 'morning' : x < 17 ? 'afternoon' : x < 21 ? 'evening' : 'night'; };
export const localDay = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const median = xs => { const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const day = t => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
const times = n => n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`;
const strength = n => n < 3 ? 'Very little evidence, so this could easily be chance.' : n < 8 ? 'Some evidence. It may still change.' : 'A fair amount of evidence.';
const theKind = { story: 'a story', analogy: 'an analogy', steps: 'step-by-step', diagram: 'a diagram' };

/** What Samvaad knows, each with its evidence. d = { student, concepts, attempts, feedback, sessions, masteryOf } */
export function patterns(d) {
  const out = [], title = id => d.concepts.find(c => c.id === id)?.title ?? id;
  const add = (group, id, text, evidence, note = '') => out.push({ group, id, text, evidence, note, correction: d.student?.corrections?.[id] });
  const s = d.student ?? {};
  if (s.name) add('told', 'told:name', `Your name is ${s.name}.`, ['You typed this.']);
  if (s.goal) add('told', 'told:goal', `Your goal: ${s.goal}`, ['You typed this.']);

  for (const t of TYPES) {
    const a = d.attempts.filter(x => x.explanationType === t && x.rewards && x.correct !== null);
    if (a.length) add('helps', `helps:${t}`, `After ${theKind[t]}, you got ${a.filter(x => x.correct).length} of ${a.length} new questions right.`,
      a.slice(-5).map(x => `${title(x.conceptId)}: ${x.correct ? 'right' : 'not right'} (${day(x.at)})`), strength(a.length));
  }
  for (const t of TYPES) {
    const f = d.feedback.filter(x => x.explanationType === t);
    if (!f.length) continue;
    const c = k => f.filter(x => x.answer === k).length, picked = f.filter(x => x.chosenBy === 'student').length;
    const parts = [['sense', 'makes sense'], ['hard', 'too hard'], ['easy', 'too easy'], ['another', 'explain it another way']].filter(([k]) => c(k)).map(([k, w]) => `“${w}” ${times(c(k))}`);
    add('likes', `likes:${t}`, `About ${TYPE_NAMES[t].toLowerCase()} explanations, you said ${parts.join(', ')}.`,
      [...f.slice(-5).map(x => `${title(x.conceptId)} (${day(x.at)})`), ...(picked ? [`You chose this kind yourself ${times(picked)}.`] : [])], strength(f.length));
  }
  const timed = d.attempts.filter(x => x.dayPart);
  if (timed.length >= 3) {
    const count = {}; timed.forEach(x => count[x.dayPart] = (count[x.dayPart] ?? 0) + 1);
    const [part, n] = Object.entries(count).sort((a, b) => b[1] - a[1])[0];
    add('habits', 'habits:time', `You mostly study ${part === 'night' ? 'at night' : `in the ${part}`}.`, Object.entries(count).map(([p, k]) => `${p}: ${k} of ${timed.length} answers`), strength(n));
  }
  const ms = d.attempts.filter(x => x.ms).map(x => x.ms);
  if (ms.length >= 3) add('habits', 'habits:pace', `You usually take about ${Math.round(median(ms) / 1000)} seconds to answer.`, [`Middle value of ${ms.length} timed answers. Slower is not worse.`], strength(ms.length));
  const spoke = d.sessions.filter(x => x.kind === 'speak' && x.metrics), persp = d.sessions.filter(x => x.kind === 'perspective');
  if (spoke.length) add('habits', 'habits:speaking', `You’ve practised speaking ${times(spoke.length)}, usually for about ${Math.round(median(spoke.map(x => x.metrics.speaking)))} seconds of talking.`,
    spoke.slice(-5).map(x => `${title(x.conceptId)}: ${x.metrics.pauses} pauses, longest ${x.metrics.longestPause.toFixed(1)} s (${day(x.at)})`), 'Measured from sound only. I don’t know what you said.');
  if (persp.length) add('habits', 'habits:perspective', `You’ve explained ideas to other listeners ${times(persp.length)}.`, persp.slice(-5).map(x => `${title(x.conceptId)}, ${x.listenerName} (${day(x.at)})`));
  for (const c of d.concepts) {
    const m = d.masteryOf(c.id);
    if (m.n) add('mastery', `mastery:${c.id}`, `${c.title}: ${masteryLabel(m)} (estimate ${Math.round(m.pKnow * 100)}%).`,
      d.attempts.filter(a => a.conceptId === c.id && a.correct !== null).slice(-5).map(a => `${a.correct ? 'Right' : 'Not right'}${a.isNew ? '' : ', repeat question'} (${day(a.at)})`), strength(m.n));
  }
  return out;
}

/** Deleting a pattern removes the data under it. Returns the changes for the caller to store. */
export function forget(id, d) {
  const [group, key] = id.split(/:(.*)/), out = { attempts: [], remove: {}, student: null };
  const corrections = { ...d.student?.corrections }; delete corrections[id];
  out.student = { corrections };
  if (group === 'told') Object.assign(out.student, { name: { name: '' }, goal: { goal: '' } }[key]);
  if (group === 'helps') out.attempts = d.attempts.filter(a => a.explanationType === key).map(a => ({ ...a, explanationType: null, rewards: false }));
  if (group === 'likes') out.remove.feedback = d.feedback.filter(f => f.explanationType === key).map(f => f.id);
  if (id === 'habits:time') out.attempts = d.attempts.map(a => ({ ...a, dayPart: null, at: new Date(a.at).setHours(0, 0, 0, 0) }));
  if (id === 'habits:pace') out.attempts = d.attempts.map(a => ({ ...a, ms: null }));
  if (id === 'habits:speaking' || id === 'habits:perspective') out.remove.speaking_sessions = d.sessions.filter(x => x.kind === (key === 'speaking' ? 'speak' : 'perspective')).map(x => x.id);
  if (group === 'mastery') { out.remove.attempts = d.attempts.filter(a => a.conceptId === key).map(a => a.id); out.remove.mastery = [['me', key]]; }
  return out;
}

/** Samvaad is there whenever the student is on their device, so suggestions are for now.
 *  This is only the time the form starts from if they would rather do it later. */
export const laterSlot = now => { const d = new Date(now); d.setHours(d.getHours() + 1, d.getMinutes() < 30 ? 30 : 60, 0, 0); return +d; };
export const MINUTES = 15;

export const KINDS = { review: 'Review', refresh: 'Refresh', learn: 'Learn', speak: 'Practise saying', perspective: 'Explain to a listener' };
export const planLink = p => ({ speak: '#/speak/', perspective: '#/listen/' })[p.kind] ? `${({ speak: '#/speak/', perspective: '#/listen/' })[p.kind]}${p.conceptId}` : `#/learn/${p.conceptId}`;

/** One suggestion with its reason, or null. Skips anything answered today or already planned. */
export function suggest(d, now) {
  const today = localDay(now), c = [];
  const push = (kind, k, reason) => c.push({ key: `${kind}:${k.id}`, kind, conceptId: k.id, title: k.title, reason });
  const info = d.concepts.map(k => ({ k, m: d.masteryOf(k.id), a: d.attempts.filter(x => x.conceptId === k.id && x.correct !== null) }));
  const has = (kind, id) => d.sessions.some(s => s.kind === kind && s.conceptId === id);
  info.filter(x => x.m.n && x.m.pKnow < 0.6).sort((x, y) => x.m.pKnow - y.m.pKnow).forEach(({ k, a }) => {
    const wrong = a.filter(x => !x.correct).length;
    push('review', k, wrong ? `${wrong} of your ${a.length} checked ${a.length === 1 ? 'answer' : 'answers'} on it ${wrong === 1 ? 'was' : 'were'} not right yet.` : `You’ve only had ${a.length} checked ${a.length === 1 ? 'answer' : 'answers'} on it, so I can’t tell yet.`);
  });
  info.filter(x => x.m.pKnow >= 0.6 && x.a.length && now - x.a.at(-1).at > 3 * 864e5).forEach(({ k, a }) =>
    push('refresh', k, `You did well on it, but your last answer was ${Math.floor((now - a.at(-1).at) / 864e5)} days ago. Coming back after a gap helps memory.`));
  const good = info.filter(x => x.m.n >= 2 && x.m.pKnow >= 0.6);
  good.filter(({ k }) => !has('speak', k.id)).forEach(({ k }) => push('speak', k, 'You’re answering its questions well, but you haven’t practised saying it aloud.'));
  good.filter(({ k }) => !has('perspective', k.id)).forEach(({ k }) => push('perspective', k, 'You know it fairly well, and you haven’t yet explained it to a different kind of listener.'));
  const fresh = info.find(x => !x.m.n && !d.attempts.some(a => a.conceptId === x.k.id));
  if (fresh) push('learn', fresh.k, `You haven’t started it, and it’s next in the list.${d.student?.goal ? ` You told me your goal is “${d.student.goal}”.` : ''}`);
  const next = c.find(x => !d.suggestions.some(s => s.key === x.key && s.day === today) && !d.plans.some(p => p.key === x.key && p.status === 'planned'));
  return next ? { ...next, startsAt: now, minutes: MINUTES } : null;
}

// ---------- Planner ----------
export const duePlans = (plans, now) => plans.filter(p => p.status === 'planned' && p.startsAt <= now).sort((a, b) => a.startsAt - b.startsAt);
export const newlyDue = (plans, now) => duePlans(plans, now).filter(p => !p.notified);
export const planTitle = (kind, title) => `${KINDS[kind]}: ${title}`;

/** RFC 5545 calendar file. Uses floating local time, so it shows at the time the student chose. */
export function ics(plan, now = Date.now()) {
  const p2 = n => String(n).padStart(2, '0'), esc = s => s.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');
  const local = t => { const d = new Date(t); return `${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}T${p2(d.getHours())}${p2(d.getMinutes())}00`; };
  const fold = l => { // at most 75 octets per line, never splitting a character
    const enc = new TextEncoder(); let out = '', n = 0;
    for (const ch of l) { const b = enc.encode(ch).length; if (n + b > 75) { out += '\r\n '; n = 1; } out += ch; n += b; }
    return out;
  };
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Samvaad//Study planner//EN', 'BEGIN:VEVENT', `UID:${plan.uid}@samvaad.local`,
    `DTSTAMP:${new Date(now).toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART:${local(plan.startsAt)}`, `DTEND:${local(plan.startsAt + plan.minutes * 60000)}`,
    `SUMMARY:${esc('Samvaad – ' + plan.title)}`, `DESCRIPTION:${esc('Open Samvaad to begin.')}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(plan.title)}`, 'TRIGGER:-PT5M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].map(fold).join('\r\n');
}
