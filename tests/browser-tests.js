import * as db from '/Samvaad/app/js/db.js';
import { loadMock } from '/Samvaad/app/js/seed.js';

const tests = [];
const test = (name, fn) => tests.push({ name, fn });
const ok = (v, m = 'expected truthy') => { if (!v) throw new Error(m); };
const eq = (a, b, m = '') => ok(JSON.stringify(a) === JSON.stringify(b), `${m} got ${JSON.stringify(a)}, wanted ${JSON.stringify(b)}`);

test('db: all requested tables exist and content loads from IndexedDB', async () => {
  const c = await db.loadContent();
  const names = [...(await db.open()).objectStoreNames];
  for (const t of ['students', 'concepts', 'explanations', 'questions', 'attempts', 'mastery', 'speaking_sessions', 'feedback', 'suggestions', 'plans']) ok(names.includes(t), t);
  eq([c.length, c[0].id, c[0].questions.length, Object.keys(c[0].explanations).length], [10, 'complexity', 5, 4]);
  eq((await db.all('questions')).length, 50);
});
test('db: content reload does not duplicate rows', async () => { await db.loadContent(); eq((await db.all('explanations')).length, 40); });
test('db: mock students stay in their own database', async () => {
  const m = await loadMock(); await loadMock();
  eq(m.students.length, 6); eq((await db.all('students')).length, 0); eq((await db.all('attempts')).length, 0);
  eq((await db.all('attempts', db.MOCK_DB)).length, 180);
});
test('db: write, read, delete; auto ids', async () => {
  const id = await db.put('attempts', { studentId: 'x' });
  eq((await db.get('attempts', id)).studentId, 'x'); await db.del('attempts', id); eq((await db.all('attempts')).length, 0);
});
test('db: delete everything removes both databases', async () => {
  await db.deleteEverything();
  eq((await indexedDB.databases()).map(d => d.name).filter(n => n.startsWith('samvaad')), []);
});

// ---------- The real app, driven in an iframe ----------
const frame = document.querySelector('#app');
const W = () => frame.contentWindow, D = () => frame.contentDocument, q = s => D().querySelector(s), text = () => q('#main').innerText;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, what, ms = 6000) => { for (let t = 0; t < ms; t += 40) { try { const v = f(); if (v) return v; } catch {} await sleep(40); } throw new Error(`waited for ${what}; page says: ${text().slice(0, 300)}`); };
const btn = t => [...D().querySelectorAll('button, a, summary')].find(b => b.textContent.trim() === t && b.checkVisibility());
const click = async t => { (await until(() => btn(t), `"${t}"`)).click(); await sleep(120); };
const go = async (hash, want) => { W().location.hash = hash; await sleep(120); await until(() => text().includes(want), want); };
const load = async (path = '') => { const p = new Promise(r => frame.onload = r); frame.src = 'about:blank'; await p; const n = new Promise(r => frame.onload = r); frame.src = '/Samvaad/app/' + path; await n; await until(() => q('#main h1'), 'first page'); };
const saved = []; // calendar files the app tries to download
const catchDownloads = () => { W().HTMLAnchorElement.prototype.click = function () { saved.push([this.download, this.href]); }; };

test('site: product page demos work and every section link lands below the bar', async () => {
  const n = new Promise(r => frame.onload = r); frame.src = '/Samvaad/'; await n; const main = s => until(() => q(s), s);
  (await main('.samples button')).click(); await until(() => q('.try .verdict').textContent === 'That’s right.', 'a right verdict');
  q('.samples button:last-child').click(); await until(() => q('.try .verdict').textContent === 'Not sure.', 'an unsure verdict');
  const says = q('.chat .them').textContent; q('[data-who=hr]').click(); ok(q('.chat .them').textContent !== says);
  D().documentElement.style.scrollBehavior = 'auto'; q('#kinds [data-i="3"]').click(); await until(() => !q('#panel .diagram').inert && q('#panel .story').inert, 'the block turned to the diagram'); W().scrollTo(0, 0); await until(() => q('.hello').style.opacity === '1' && q('.leaf'), 'the doors at the start');
  W().scrollTo(0, q('.hero').offsetHeight - W().innerHeight); await until(() => q('.dawn').style.opacity === '1' && !q('.nav.over'), 'walked through the door');
  for (const a of D().querySelectorAll('.nav nav a')) { a.click(); await until(() => { const h = q(a.getAttribute('href') + ' h2').getBoundingClientRect(); return h.top >= 50 && h.top < W().innerHeight; }, `${a.textContent} heading in view`); }
  q('[data-theme-set=dark]').click(); eq(D().documentElement.dataset.theme, 'dark'); eq(D().documentElement.scrollWidth, D().documentElement.clientWidth);
});
test('app: keeps the theme picked on the product page; "How it works" opens before sign-up', async () => {
  await load('#/about'); eq(D().documentElement.dataset.theme, 'dark'); ok(text().includes('What it can’t do')); W().localStorage.removeItem('samvaad-theme'); W().location.hash = '';
});
test('app: first visit shows the homepage sequence and an install button', async () => {
  await load(); await click('Skip intro'); await until(() => btn('Install Samvaad'), 'install'); ok(text().includes('Meet Samvaad.')); await click('Begin'); ok(W().location.hash === '#/welcome'); ok(!q('[name=freeTime]'), 'no fixed study time is asked for');
});
test('app: onboarding can be skipped; nothing is claimed about a new student', async () => {
  await click('Skip all of this'); await until(() => W().location.hash === '#/home', 'home'); ok(text().includes('Nothing yet.'));
  const s = await db.get('students', 'me'); ok(s && !s.name && !s.isMock);
});
test('app: explanation → feedback → question → mastery, all logged', async () => {
  await go('#/learn/complexity', 'How does this sound?');
  for (const b of ['Makes sense', 'Too hard', 'Too easy', 'Explain it another way']) ok(btn(b), b);
  const first = q('#main article h2').innerText; await click('Explain it another way'); ok(q('#main article h2').innerText !== first, 'a different kind');
  await click('Too hard'); ok(text().includes('IN ONE LINE') || text().includes('In one line')); await click('Makes sense');
  await until(() => q('input[name=a]'), 'options'); q('input[name=a][value="0"]').click(); await click('Check my answer'); await until(() => text().includes('That’s right.'), 'verdict');
  const [a] = await db.all('attempts'); eq([a.correct, a.isNew, a.rewards, a.conceptId], [true, true, true, 'complexity']); ok(a.explanationType && a.ms >= 0 && a.dayPart);
  eq((await db.all('feedback')).map(f => f.answer), ['another', 'hard', 'sense']); ok((await db.all('mastery'))[0].pKnow > .4);
  await click('Another question'); q('input[name=a][value="0"]').click(); await click('Check my answer'); await until(() => text().includes('Not quite.'), 'wrong verdict');
  eq((await db.all('attempts'))[1].rewards, false, 'only first question after an explanation is a reward');
});
test('app: typed answers can be right, "not sure" or disputed', async () => {
  const typed = async t => { await go('#/learn', 'Ten ideas'); await go('#/learn/hashing', 'How does this sound?'); await click('Too easy'); (await until(() => q('textarea'), 'typed question')).value = t; await click('Check my answer'); };
  await typed('hmm maybe <b>magic</b>'); await until(() => text().includes('Not sure.'), 'unsure'); ok(!q('#main b'), 'answer is escaped'); ok(text().includes('<b>magic</b>'));
  eq((await db.all('attempts')).at(-1).correct, null); eq((await db.all('mastery')).find(m => m.conceptId === 'hashing').n, 0);
  for (let i = 0; i < 4; i++) { await click('Another question'); (q('input[name=a]')).click(); await click('Check my answer'); await until(() => q('.verdict'), 'verdict'); }
  await click('Another question'); (await until(() => q('textarea'), 'typed repeat')).value = 'many keys collide in the same bucket so it checks them one by one'; await click('Check my answer'); await until(() => text().includes('That’s right.'), 'right');
  const n = (await db.all('mastery')).find(m => m.conceptId === 'hashing').n; await click('The checker got this wrong'); await until(() => text().includes('Thanks for telling me.'), 'disputed');
  eq((await db.all('mastery')).find(m => m.conceptId === 'hashing').n, n - 1);
});
test('app: listener talk branches, then reflection is saved', async () => {
  await go('#/listen/deadlock/interviewer', 'Technical interviewer'); q('textarea').value = 'I would look at the locks.'; await click('Continue');
  await click('Restart the server.'); await until(() => text().includes('It freezes again tomorrow.'), 'stuck branch');
  D().querySelector('.replies button').click(); await until(() => text().includes('Two services transfer money'), 'follow-up');
  [...D().querySelectorAll('.replies button')].find(b => b.innerText.startsWith('Always lock')).click(); await click('Look back on the talk');
  q('#need').value = 'reasons'; await click('Finish'); await until(() => text().includes('What the author had in mind'.toUpperCase()) || text().includes('What the author had in mind'), 'comparison');
  const s = (await db.all('speaking_sessions'))[0]; eq([s.kind, s.listener, s.need, s.path.length], ['perspective', 'interviewer', 'reasons', 3]);
});
test('app: suggestion → Not now is not repeated; Yes starts now; Change it plans and makes a calendar file', async () => {
  await go('#/home', 'How does this sound?'); catchDownloads(); const h1 = q('#sug').innerText;
  eq((await db.all('plans')).length, 0, 'nothing happens before a yes'); await click('Not now'); await until(() => text().includes('again today'), 'reply');
  await go('#/learn', 'Ten ideas'); await go('#/home', 'How does this sound?'); ok(q('#sug').innerText !== h1, 'a different suggestion');
  await click('Yes'); await until(() => /#\/(learn|speak|listen)\//.test(W().location.hash), 'activity starts now'); eq((await db.all('plans')).length, 0);
  await go('#/home', 'How does this sound?'); await click('Change it'); await until(() => q('#when'), 'form'); q('#minutes').value = 35; await click('Yes, plan this'); await until(() => text().includes('Planned your way'), 'changed'); eq((await db.all('plans'))[0].minutes, 35);
  eq(saved[0][0], 'samvaad-study.ics'); ok((await (await fetch(saved[0][1])).text()).startsWith('BEGIN:VCALENDAR'));
  eq((await db.all('suggestions')).map(s => s.status), ['dismissed', 'accepted', 'changed']);
});
test('app: due reminder shows when the app opens and can be closed', async () => {
  const p = (await db.all('plans'))[0]; await db.put('plans', { ...p, startsAt: Date.now() - 60000 }); await load();
  await until(() => q('#due').innerText.includes('Due:'), 'reminder'); await click('Mark done'); await until(() => !q('#due').innerText, 'cleared'); eq((await db.get('plans', p.id)).status, 'done');
});
test('app: "What I know about you" shows evidence; correct and delete work', async () => {
  await go('#/reflect', 'What helps you answer'); ok(text().includes('What you like') && text().includes('Time complexity: '));
  D().querySelector('[data-do=correct][data-arg="mastery:complexity"]').click(); await until(() => q('#dlg[open] input[value=less]'), 'dialog'); q('#dlg input[value=less]').click(); q('#dlg [form=cf]').click(); await until(() => text().includes('Your correction'), 'correction');
  D().querySelector('[data-do=forget][data-arg="mastery:complexity"]').click(); (await until(() => q('#dlg[open] [data-do=forgetNow]'), 'confirm')).click(); await until(() => !text().includes('Time complexity: '), 'gone');
  ok(!(await db.all('attempts')).some(a => a.conceptId === 'complexity')); ok(!(await db.all('mastery')).some(a => a.conceptId === 'complexity'));
});

test('voice: asks first, records samples, measures, spots, deletes (fake microphone)', async () => {
  await go('#/speak/deadlock', 'Say it aloud'); let asked = 0; const md = W().navigator.mediaDevices, real = md.getUserMedia.bind(md); md.getUserMedia = c => { asked++; return real(c); };
  await click('Start recording'); await until(() => q('#dlg[open]').textContent.includes('May I use the microphone?'), 'our own question first'); eq(asked, 0);
  await click('Yes, use it'); await until(() => btn('Stop'), 'recording'); eq(asked, 1); await sleep(3500); await click('Stop'); await until(() => text().includes('How it sounded'), 'result');
  const s = (await db.all('speaking_sessions')).find(s => s.kind === 'speak'); ok(s.metrics.total > 2.5 && s.metrics.speaking > 0, JSON.stringify(s.metrics)); globalThis.spoke = s.metrics; ok(!s.audio, 'sound is not kept by default');
  await click('Keep recording'); await until(() => btn('Delete recording'), 'kept'); ok((await db.get('speaking_sessions', s.id)).audio.byteLength > 80000);
  await click('Delete recording'); await until(() => btn('Keep recording'), 'removed'); ok(!(await db.get('speaking_sessions', s.id)).audio);
  for (let i = 0; i < 10 && (await db.all('voice_templates')).length < 3; i++) { q('[data-do=sample][data-arg=deadlock]').click(); await sleep(2900 + i * 130); }
  eq((await db.all('voice_templates')).length, 3, 'three samples'); ok((await db.all('voice_templates'))[0].frames[0].length === 12);
  await click('Try again'); await click('Start recording'); await until(() => btn('Stop'), 'recording'); await sleep(5000); await click('Stop'); await until(() => /“deadlock”: something sounded like it/.test(text()), 'key word heard');
  q('[data-do=clearSamples]').click(); await sleep(300); eq((await db.all('voice_templates')).length, 0);
});
test('read aloud: uses only on-device voices, otherwise says so', async () => {
  await go('#/learn/dp', 'How does this sound?'); const w = W(), spoken = []; Object.defineProperty(w.speechSynthesis, 'speak', { value: u => spoken.push(u.voice), configurable: true });
  const voices = v => Object.defineProperty(w.speechSynthesis, 'getVoices', { value: () => v, configurable: true });
  voices([{ name: 'Cloud', lang: 'en-US', localService: false }]); await click('Read aloud'); await until(() => q('#read-note').textContent.includes('no English voice'), 'text fallback'); eq(spoken.length, 0);
});
test('app: no request leaves the site, and the browser blocks attempts', async () => {
  const urls = W().performance.getEntriesByType('resource').map(r => r.name); ok(urls.length > 5); ok(urls.every(u => u.startsWith(location.origin) || u.startsWith('blob:')), String(urls));
  let blocked = false; D().addEventListener('securitypolicyviolation', () => blocked = true); await W().eval; 
  const s = D().createElement('img'); s.src = 'https://example.invalid/x.png'; D().body.append(s); await until(() => blocked, 'CSP block');
});

test('edge: every order of reactions (4 × 4 × 4) keeps the lesson usable', async () => {
  const keys = ['sense', 'hard', 'easy', 'another']; let n = 0;
  for (const a of keys) for (const b of keys) for (const c of keys) {
    W().location.hash = '#/learn'; await until(() => text().includes('Ten ideas'), 'list'); W().location.hash = '#/learn/threads'; await until(() => q('#main article'), 'lesson');
    for (const k of [a, b, c]) { const x = q(`[data-do=feedback][data-arg=${k}]`); if (!x) break; const before = (await db.all('feedback')).length; x.click(); await until(() => true, ''); for (let t = 0; t < 50 && (await db.all('feedback')).length === before; t++) await sleep(5); await sleep(15); }
    ok(q('#main article') || q('#main form[data-submit=answer]'), [a, b, c].join()); n++;
  } eq(n, 64);
});
test('edge: names in any script, HTML and very long goals are shown as plain text', async () => {
  for (const name of ['अनन्या', 'ಅನನ್ಯ', 'نور', '小明', '👩‍🔬', '<img src=x onerror=alert(1)>', "O'Brien & \"Co\""]) {
    const s = await db.get('students', 'me'); await db.put('students', { ...s, name, goal: 'ग'.repeat(120) }); await load(); await go('#/home', 'What would you like'); ok(q('#main h1').textContent.endsWith(', ' + name), name); ok(!q('#main h1 img'));
  }
});
test('edge: unknown addresses, double clicks and back/forward are safe', async () => {
  for (const x of ['#/nope', '#/learn/nope', '#/listen/tcp/nope', '#/speak/nope', '#/%', '#//']) { W().location.hash = x; await sleep(80); ok(q('#main h1'), x); }
  await go('#/learn/deadlock', 'How does this sound?'); await click('Makes sense'); await until(() => q('input[name=a]'), 'question'); q('input[name=a]').click(); const n = (await db.all('attempts')).length, b = btn('Check my answer'); b.click(); b.click(); b.click(); await sleep(400); eq((await db.all('attempts')).length, n + 1, 'one answer, not three');
  W().history.back(); await sleep(200); ok(q('#main h1')); W().history.forward(); await sleep(200); ok(q('#main h1'));
});
test('edge: 400 random clicks and answers cause no errors', async () => {
  await load(); const errs = []; W().addEventListener('error', e => errs.push(e.message)); W().addEventListener('unhandledrejection', e => errs.push(String(e.reason))); const ce = W().console.error; W().console.error = (...a) => { errs.push(a.join(' ')); ce(...a); };
  W().HTMLAnchorElement.prototype.click = function () { if (!this.download) this.dispatchEvent(new (W().MouseEvent)('click', { bubbles: true, cancelable: true })); };
  let seed = 7; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647, pages = ['home', 'learn', 'express', 'prepare', 'reflect', 'about', 'learn/tcp', 'learn/paging', 'listen/dp/hr'];
  for (let i = 0; i < 400; i++) {
    if (i % 25 === 0) W().location.hash = '#/' + pages[Math.floor(r() * pages.length)];
    for (const x of D().querySelectorAll('textarea, input[type=text]')) if (!x.value) x.value = ['no idea', 'यह क्या है', 'half of the items are removed'][Math.floor(r() * 3)];
    const root = q('#dlg').open ? q('#dlg') : D(), els = [...root.querySelectorAll('button, #main a, #dock a, input[type=radio], summary')].filter(e => e.checkVisibility() && !/startTalk|sample|toggleAlerts|deleteAllNow|install/.test(e.dataset.do ?? ''));
    if (els.length) els[Math.floor(r() * els.length)].click(); await sleep(12);
  }
  if (q('#dlg').open) q('#dlg').close(); eq(errs, []); ok(q('#main h1'));
  for (const m of await db.all('mastery')) ok(m.pKnow >= 0 && m.pKnow <= 1);
});
test('pwa: manifest is relative and icons exist; app loads offline', async () => {
  const m = await (await fetch('/Samvaad/app/manifest.webmanifest')).json(); eq([m.start_url, m.scope, m.display], ['./', './', 'standalone']);
  for (const i of m.icons) { const b = await createImageBitmap(await (await fetch('/Samvaad/app/' + i.src)).blob()); eq(`${b.width}x${b.height}`, i.sizes); }
  await until(() => W().navigator.serviceWorker.controller, 'service worker in control', 8000);
  const mark = await db.put('attempts', { studentId: 'me', conceptId: 'indexing', questionId: 'indexing:0', kind: 'choice', correct: true, isNew: true, at: Date.now() });
  await fetch('/offline'); let dead = false; try { await fetch('/Samvaad/app/index.html', { cache: 'no-store' }); } catch { dead = true; } ok(dead, 'server really is unreachable');
  await load(); await go('#/learn/indexing', 'How does this sound?'); ok(await db.get('attempts', mark), 'data saved before going offline is still there');
});
test('app: delete everything returns to a first visit', async () => {
  await go('#/reflect', 'Delete all my data'); q('[data-do=deleteAll]').click(); await sleep(150); q('#dlg [data-do=deleteAllNow]').click();
  await until(() => btn('Begin') && !W().location.hash.includes('reflect'), 'intro'); await until(async () => true, ''); ok(!(await db.get('students', 'me'))); eq((await db.all('attempts')).length, 0);
});

const results = [];
for (const { name, fn } of tests) {
  try { await fn(); results.push({ name, note: name.startsWith('voice') && JSON.stringify(globalThis.spoke) }); } catch (e) { results.push({ name, error: String(e.stack || e).slice(0, 600) }); }
}
await fetch('/result', { method: 'POST', body: JSON.stringify(results) });
