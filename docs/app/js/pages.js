// Home, welcome, planner, "What I know about you" and About pages.
import { h, S, $, icon, thumb, save, remove, refresh, saveStudent, saveMastery, mastery, dialog, download, fmtDate, fmtWhen, plural, loadState } from './ui.js';
import * as db from './db.js';
import { patterns, forget, suggest, duePlans, newlyDue, laterSlot, MINUTES, ics, planLink, planTitle, KINDS, localDay } from './agent.js';
import { arms } from './engine.js';
import { TYPES, TYPE_NAMES } from './content.js';
import { EVAL } from './model.js';

const data = () => ({ student: S.student, concepts: S.concepts, attempts: S.attempts, feedback: S.feedback, sessions: S.speaking_sessions, suggestions: S.suggestions, plans: S.plans, masteryOf: mastery });
export const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const installButton = () => !installed() && h`<button class="install" data-do="install">Install Samvaad</button>`;

// ---------- First visit ----------
export const introPage = now => h`<div class="intro ${now ? 'now' : ''}">
  <p class="line l1">You are constantly changing.</p><p class="line l2">So should the technology<br>that understands you.</p>
  <div class="meet"><h1 tabindex="-1">Meet Samvaad.</h1><p class="tag">One idea, many ways in</p></div>
  <div class="cta"><a class="begin" href="${S.student ? '#/home' : '#/welcome'}">Begin</a>${installButton()}</div>
  <button class="link skipbtn" data-do="skipIntro">Skip intro</button></div>`;

const studentFields = s => h`
  <div class="field"><label for="name">What should I call you?</label><input id="name" name="name" autocomplete="off" maxlength="40" value="${s?.name}"></div>
  <div class="field"><label for="goal">What are you hoping to get better at?</label><input id="goal" name="goal" autocomplete="off" maxlength="120" value="${s?.goal}"></div>`;
export const welcomePage = () => h`<div class="page narrow center"><header><h1 tabindex="-1">Before we start</h1><p>Answer any of these, or none. Everything stays on this device, and you can change or delete it later. There’s no set study time: open Samvaad whenever you’re on your device.</p></header>
  <form class="card" data-submit="welcome">${studentFields(S.student)}<div class="row"><button class="primary big">Continue</button><button type="button" class="link" data-do="skipWelcome">Skip all of this</button></div></form></div>`;

// ---------- Home ----------
const greeting = () => { const x = new Date().getHours(); return x < 12 ? 'Good Morning' : x < 17 ? 'Good Afternoon' : 'Good Evening'; };
let changing = false, current = null, lastReply = '';
function suggestionCard() {
  current = suggest(data(), Date.now());
  if (lastReply) { const t = lastReply; lastReply = ''; return h`<section class="card" role="status"><p>${t}</p></section>`; }
  if (!current) return '';
  if (changing) return h`<form class="card hot" data-submit="saveChange"><p class="eyebrow">Do it later, or change it</p>${planFields({ ...current, startsAt: laterSlot(Date.now()) })}<div class="row"><button class="primary">Yes, plan this</button><button type="button" data-do="notNow">Not now</button></div></form>`;
  return h`<section class="card hot feature" aria-labelledby="sug"><div><p class="eyebrow">A suggestion</p><h2 id="sug">${planTitle(current.kind, current.title)}</h2>
    <p>Now, while you’re here. About ${current.minutes} minutes.</p><p class="mute"><strong>Why:</strong> ${current.reason}</p>
    <p>How does this sound?</p><div class="row"><button class="primary" data-do="yes">Yes</button><button data-do="change">Change it</button><button data-do="notNow">Not now</button></div>
    <p class="small mute">“Yes” starts it now. “Change it” lets you pick something else or a later time, and saves a calendar file.</p></div>${thumb(S.concepts.find(c => c.id === current.conceptId))}</section>`;
}
export function homePage() {
  const seen = patterns(data()).filter(p => ['helps', 'habits', 'mastery'].includes(p.group)).slice(0, 3);
  const tile = (k, t, d) => h`<a class="tile" href="#/${k}">${icon(k)}<h3>${t}</h3><p>${d}</p></a>`;
  return h`<div class="page"><header><h1 tabindex="-1">${greeting()}${S.student.name && `, ${S.student.name}`}</h1><p>What would you like to work on?</p></header>
  ${suggestionCard()}
  <nav class="tiles" aria-label="Sections">${tile('learn', 'Learn', 'One idea, explained four ways.')}${tile('express', 'Express', 'Practise a viva, technical or HR round.')}${tile('prepare', 'Prepare', 'Plan when to study.')}${tile('reflect', 'Reflect', 'What I know about you.')}</nav>
  <section><h2>Samvaad noticed</h2>${seen.length ? h`<ul class="list">${seen.map(p => h`<li><div><h3>${p.text}</h3><p>${p.note}</p></div></li>`)}</ul>` : h`<p class="empty">Nothing yet. I’ll only write here what your own answers show.</p>`}</section></div>`;
}
export function dueBar() {
  const due = duePlans(S.plans, Date.now());
  if (!due.length) return '';
  const p = due[0];
  return h`<div class="bar"><p><strong>Due:</strong> ${p.title} <span class="mute small">(${fmtWhen(p.startsAt)}${due.length > 1 ? `, and ${due.length - 1} more` : ''})</span></p>
    <a class="btn primary" href="${planLink(p)}">Start</a><button data-do="planDone" data-arg="${p.id}">Mark done</button><button data-do="planSkip" data-arg="${p.id}">Skip it</button></div>`;
}

// ---------- Prepare ----------
const toInput = t => { const d = new Date(t); return `${localDay(t)}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const planFields = p => h`<div class="fields"><div class="field"><label for="kind">What</label><select id="kind" name="kind">${Object.entries(KINDS).map(([k, v]) => h`<option value="${k}" ${k === p.kind ? 'selected' : ''}>${v}</option>`)}</select></div>
  <div class="field"><label for="conceptId">Idea</label><select id="conceptId" name="conceptId">${S.concepts.map(c => h`<option value="${c.id}" ${c.id === p.conceptId ? 'selected' : ''}>${c.title}</option>`)}</select></div>
  <div class="field"><label for="when">When</label><input id="when" name="when" type="datetime-local" required value="${toInput(p.startsAt)}"></div>
  <div class="field"><label for="minutes">Minutes</label><input id="minutes" name="minutes" type="number" min="5" max="180" required value="${p.minutes}"></div></div>`;
const readPlan = form => { const f = new FormData(form); return { kind: f.get('kind'), conceptId: f.get('conceptId'), startsAt: +new Date(f.get('when')), minutes: +f.get('minutes') }; };

async function addPlan(p) {
  const title = planTitle(p.kind, S.concepts.find(c => c.id === p.conceptId).title);
  const plan = await save('plans', { key: `${p.kind}:${p.conceptId}`, kind: p.kind, conceptId: p.conceptId, startsAt: p.startsAt, minutes: p.minutes, title, status: 'planned', uid: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}` });
  icsFile(plan); return plan;
}
const icsFile = p => download('samvaad-study.ics', 'text/calendar', ics(p));

export function preparePage() {
  const up = S.plans.filter(p => p.status === 'planned').sort((a, b) => a.startsAt - b.startsAt), old = S.plans.filter(p => p.status !== 'planned').slice(-8).reverse();
  return h`<div class="page narrow"><header><h1 tabindex="-1">Prepare</h1><p>Study whenever you like. If you want a set time, plan it here and I’ll remind you when Samvaad is open. For a reminder when it’s closed, add the calendar file to your calendar.</p></header>
  <section><h2>Planned</h2>${up.length ? h`<ul class="list">${up.map(p => h`<li><div><h3><a href="${planLink(p)}">${p.title}</a></h3><p>${fmtWhen(p.startsAt)}, ${p.minutes} minutes</p></div><div class="chips"><button data-do="planIcs" data-arg="${p.id}">Calendar file</button><button data-do="planDone" data-arg="${p.id}">Done</button><button data-do="planDelete" data-arg="${p.id}">Delete</button></div></li>`)}</ul>` : h`<p class="empty">Nothing planned.</p>`}</section>
  <details class="plain" ${up.length ? '' : 'open'}><summary>Plan a session yourself</summary><form class="card" data-submit="addPlan">${planFields({ kind: 'learn', startsAt: laterSlot(Date.now()), minutes: MINUTES })}<button class="primary">Add and save calendar file</button></form></details>
  ${alerts()}
  ${old.length > 0 && h`<h2>Earlier</h2><ul class="list">${old.map(p => h`<li><div><h3>${p.title}</h3><p>${fmtWhen(p.startsAt)}, ${p.status}</p></div><button data-do="planDelete" data-arg="${p.id}">Delete</button></li>`)}</ul>`}</div>`;
}

// Alerts while Samvaad is open, even behind other windows. A website cannot run once it is fully closed.
const canAlert = () => 'Notification' in window && 'serviceWorker' in navigator;
const alertsOn = () => canAlert() && S.student?.alerts && Notification.permission === 'granted';
const alerts = () => h`<section class="card"><h2>Alerts while you work</h2><p>Leave Samvaad open behind your other windows and it can alert you when a session is due. It can’t run once it’s fully closed.</p>
  ${canAlert() ? h`<button data-do="toggleAlerts">${alertsOn() ? 'Turn alerts off' : 'Turn alerts on'}</button>` : h`<p>This browser doesn’t support alerts.</p>`}
  <details><summary>Start Samvaad with my computer</summary><p class="small">Install Samvaad first. In Chrome or Edge on a computer, open the browser’s installed-apps page (chrome://apps or edge://apps), find Samvaad and turn on starting it when you sign in. The wording varies by version. Phones don’t offer this for web apps.</p></details></section>`;
export async function checkAlerts() {
  if (!S.student || !document.hidden || !alertsOn()) return;
  const reg = await navigator.serviceWorker.ready;
  for (const p of newlyDue(S.plans, Date.now())) {
    await save('plans', { ...p, notified: true });
    await reg.showNotification('Samvaad', { body: p.title, tag: `plan-${p.id}`, icon: 'icons/icon-192.png', data: planLink(p) });
  }
}

// ---------- Reflect ----------
const GROUPS = {
  told: ['What you told me', ''],
  helps: ['What helps you answer', 'Based only on new questions you answered right after an explanation. This is what guides which explanation I pick.'],
  likes: ['What you like', 'Based on your reactions. Liking something and learning from it can differ, so this does not guide my picks.'],
  habits: ['Your habits', ''], mastery: ['How well you know each idea', 'Estimates from your checked answers.'],
};
const EFFECT = { more: 'It’s more than this says', less: 'It’s less than this says', note: 'Just add a note' };
export function reflectPage() {
  const ps = patterns(data()), a = arms(S.attempts, S.mock.attempts, S.student.corrections);
  return h`<div class="page narrow"><header><h1 tabindex="-1">What I know about you</h1><p>Everything here comes from this device. You can correct or delete any of it. These are patterns so far, not a “learning style”: they can change with every answer.</p></header>
  ${Object.entries(GROUPS).map(([g, [title, note]]) => { const list = ps.filter(p => p.group === g); return h`<section><h2>${title}</h2><p class="mute small">${note}</p>
    ${list.length ? h`<ul class="list">${list.map(p => h`<li><div><h3>${p.text}</h3>${p.correction && h`<p class="gold-t">Your correction: ${EFFECT[p.correction.effect]}${p.correction.note && `. “${p.correction.note}”`}</p>`}
      <details><summary>Evidence</summary>${p.evidence.map(e => h`<p>${e}</p>`)}${p.note && h`<p>${p.note}</p>`}</details></div>
      <div class="chips"><button data-do="correct" data-arg="${p.id}" aria-label="Correct: ${p.text}">Correct</button><button data-do="forget" data-arg="${p.id}" aria-label="Delete: ${p.text}">Delete</button></div></li>`)}</ul>` : h`<p class="empty">Nothing yet.</p>`}
    ${g === 'helps' && h`<details><summary>Current estimates behind my picks</summary>${TYPES.map(t => h`<p>${TYPE_NAMES[t]}: about ${Math.round(a[t].mean * 100)}% chance of a right answer. ${Math.round(a[t].ownShare * 100)}% of this rests on your answers and ${100 - Math.round(a[t].ownShare * 100)}% on made-up example students.</p>`)}</details>`}</section>`; })}
  <section><h2>Recordings</h2>${recordings()}</section>
  <section class="card"><h2>Delete all my data</h2><p>Removes your answers, plans, recordings and everything else Samvaad stored in this browser. It can’t be undone. Calendar files you already saved are not affected.</p><button class="danger" data-do="deleteAll">Delete everything</button></section>
  <ul class="list"><li><div><h3><a href="#/about">How Samvaad works, its limits, and facts for teachers to check</a></h3></div></li></ul></div>`;
}
function recordings() {
  const kept = S.speaking_sessions.filter(s => s.audio), n = S.voice_templates.length;
  return h`<p class="mute small">Recordings are kept only when you choose “Keep recording”.</p>
  ${kept.length > 0 && h`<ul class="list">${kept.map(s => h`<li><div><h3>${S.concepts.find(c => c.id === s.conceptId)?.title}</h3><p>${fmtDate(s.at)}, ${Math.round(s.metrics.total)} seconds</p></div><button data-do="deleteAudio" data-arg="${s.id}">Delete recording</button></li>`)}</ul>`}
  <p>${kept.length ? '' : 'No recordings kept. '}${n ? h`${plural(n, 'voice sample')} of your key words stored as sound patterns. <button class="link" data-do="deleteTemplates">Delete voice samples</button>` : 'No key-word voice samples stored.'}</p>`;
}

// ---------- About ----------
export const aboutPage = () => h`<div class="page narrow"><header>${!S.student && h`<p class="eyebrow"><a href="../">Samvaad</a></p>`}<h1 tabindex="-1">How Samvaad works</h1><p>And where it falls short.</p></header>
  <section class="card"><h2>What it can’t do</h2><ul>
    <li>No teacher has checked the lessons yet. The facts to verify are listed below.</li>
    <li>It can’t understand speech. It measures volume, pauses and talking time, and compares sounds with your own samples of a few key words. It never knows whether what you said is right.</li>
    <li>Short typed answers are judged by a small neural network and a simpler word model, both trained only on examples written for this app. On ${EVAL.blind.total} answers kept out of training, they got ${EVAL.blind.right} right and ${EVAL.blind.wrong} wrong, and said “not sure” to ${EVAL.blind.unsure}. The same author wrote those, so expect worse with real students. It follows wording, not reasoning.</li>
    <li>It judges answers in English. It doesn’t detect moods or emotions, and it only knows how you feel about an explanation if you press a button.</li>
    <li>Mastery and “what helps” are estimates from few answers, with settings chosen by hand.</li>
    <li>The examiner’s and interviewers’ replies are written in advance. They don’t react to what you type.</li>
    <li>It covers ten topics, not a whole syllabus, and can’t promise marks or a job.</li>
    <li>Reminders and alerts work only while Samvaad is open. Your calendar can remind you when it’s closed.</li>
    <li>Browsers can clear stored data, for example when space is low or after long disuse. Installing the app lowers that risk.</li></ul></section>
  <section class="card"><h2>Your data</h2><p>There are no accounts, analytics or outside services. The page tells the browser to block connections to any other server. Your web host can still see that someone downloaded the app’s files.</p></section>
  <section class="card"><h2>Made-up example students</h2><p>These ${S.mock.students.length} students don’t exist. A random simulation produced their ${S.mock.attempts.length} answers, to give the app a starting guess before it has yours. They sit in a separate database.</p><ul>${S.mock.students.map(s => { const a = S.mock.attempts.filter(x => x.studentId === s.id); return h`<li>${s.name}: ${a.filter(x => x.correct).length} of ${a.length} right</li>`; })}</ul></section>
  <section class="card"><h2>Facts for a teacher to verify</h2>${S.concepts.map(c => h`<details><summary>${c.title} (${c.facts.length})</summary><ul>${c.facts.map(f => h`<li>${f}</li>`)}</ul></details>`)}</section></div>`;

// ---------- Actions ----------
const answered = (status, extra = {}) => save('suggestions', { key: current.key, kind: current.kind, conceptId: current.conceptId, reason: current.reason, startsAt: current.startsAt, minutes: current.minutes, day: localDay(Date.now()), status, ...extra });
const setPlan = async (id, status) => { const p = S.plans.find(x => x.id === +id); if (p) await save('plans', { ...p, status }); return true; };
const tidy = f => ({ name: f.get('name').trim(), goal: f.get('goal').trim() });

export const pageActions = {
  async welcome(form) { await saveStudent(tidy(new FormData(form))); location.hash = S.wanted ?? '#/home'; },
  async skipWelcome() { await saveStudent({}); location.hash = S.wanted ?? '#/home'; },
  async yes() { const to = planLink(current); await answered('accepted'); location.hash = to; },
  change() { changing = true; return true; },
  async saveChange(form) { const p = readPlan(form); await answered('changed', p); const s = await addPlan(p); changing = false; lastReply = `Planned your way, for ${fmtWhen(s.startsAt)}. The calendar file has been saved to your downloads.`; return true; },
  async notNow() { await answered('dismissed'); changing = false; lastReply = 'No problem. I won’t bring that one up again today.'; return true; },
  async toggleAlerts() {
    if (alertsOn()) { await saveStudent({ alerts: false }); return true; }
    if (await Notification.requestPermission() !== 'granted') { dialog('Alerts are blocked', h`<p>Your browser isn’t letting Samvaad show alerts. You can change that in its settings for this site.</p>`); return; }
    await saveStudent({ alerts: true }); return true;
  },
  async addPlan(form) { await addPlan(readPlan(form)); return true; },
  planIcs(id) { icsFile(S.plans.find(p => p.id === +id)); },
  planDone: id => setPlan(id, 'done'), planSkip: id => setPlan(id, 'skipped'),
  async planDelete(id) { await remove('plans', +id); return true; },
  correct(id) {
    if (id.startsWith('told:')) return dialog('Correct what you told me', h`<form id="cf" data-submit="saveTold">${studentFields(S.student)}</form>`, h`<button class="primary" form="cf">Save</button><button data-do="closeDialog">Cancel</button>`);
    const p = patterns(data()).find(x => x.id === id);
    const steers = /^(helps|mastery):/.test(id);
    dialog('What’s wrong with this?', h`<p>${p.text}</p><form id="cf" data-submit="saveCorrection" data-arg="${id}"><fieldset><legend class="sr">Correction</legend>${Object.entries(EFFECT).map(([k, v]) => h`<label class="opt"><input type="radio" name="effect" value="${k}" required ${k === p.correction?.effect ? 'checked' : ''}><span>${v}</span></label>`)}</fieldset>
      <label for="note">Note (optional)</label><input id="note" name="note" maxlength="200" value="${p.correction?.note}"><p class="small mute">${steers ? '“More” or “less” shifts my estimate a little. New answers can still outweigh it.' : 'I’ll show your correction beside this pattern.'}</p></form>`,
      h`<button class="primary" form="cf">Save</button><button data-do="closeDialog">Cancel</button>`);
  },
  async saveTold(form) { await saveStudent(tidy(new FormData(form))); $('#dlg').close(); return true; },
  async saveCorrection(form) {
    const f = new FormData(form), id = form.dataset.arg;
    await saveStudent({ corrections: { ...S.student.corrections, [id]: { effect: f.get('effect'), note: f.get('note').trim(), at: Date.now() } } });
    if (id.startsWith('mastery:')) await saveMastery(id.slice(8));
    $('#dlg').close(); return true;
  },
  forget(id) {
    const what = { told: 'I’ll forget this.', helps: 'Your answers stay for mastery, but I’ll forget which explanation came before them.', likes: 'I’ll delete these reactions.', mastery: 'I’ll delete all your answers on this idea, including what they showed about helpful explanations.' }[id.split(':')[0]]
      ?? { 'habits:time': 'I’ll delete the time of day from your answers.', 'habits:pace': 'I’ll delete how long your answers took.', 'habits:speaking': 'I’ll delete your speaking sessions, including any kept recordings.', 'habits:perspective': 'I’ll delete your listener sessions and what you wrote in them.' }[id];
    dialog('Delete this?', h`<p>${what} This can’t be undone.</p>`, h`<button class="primary" data-do="forgetNow" data-arg="${id}">Delete</button><button data-do="closeDialog">Cancel</button>`);
  },
  async forgetNow(id) {
    const f = forget(id, data());
    if (f.attempts.length) await db.putAll('attempts', f.attempts);
    for (const [t, ids] of Object.entries(f.remove)) for (const k of ids) await db.del(t, k);
    await saveStudent(f.student); await loadState(); $('#dlg').close(); return true;
  },
  async deleteAudio(id) { const { audio, ...rest } = S.speaking_sessions.find(s => s.id === +id); await save('speaking_sessions', rest); return true; },
  async deleteTemplates() { for (const t of S.voice_templates) await db.del('voice_templates', t.id); await refresh('voice_templates'); return true; },
  deleteAll() { dialog('Delete everything?', h`<p>All your answers, plans and recordings on this device will be gone for good.</p>`, h`<button class="primary" data-do="deleteAllNow">Delete everything</button><button data-do="closeDialog">Cancel</button>`); },
  async deleteAllNow() { await db.deleteEverything(); localStorage.removeItem('samvaad-theme'); location.hash = ''; location.reload(); },
};
export const leaveHome = () => { changing = false; lastReply = ''; };
