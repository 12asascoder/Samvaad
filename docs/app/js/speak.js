// Say it aloud: microphone consent, key-word samples, recording, measurements.
import { h, S, $, concept, save, remove, dialog, say, plural } from './ui.js';
import { record, measure, spot, makeTemplate, wav } from './voice.js';
import { dayPart } from './agent.js';

const MAX = 180, SAMPLE_MS = 2200;
let V = null, consent = false;
export function leaveSpeak() { V?.rec?.stop().catch(() => {}); clearInterval(V?.timer); if (V?.url) URL.revokeObjectURL(V.url); V = null; }

const samples = w => S.voice_templates.filter(t => t.word === w);
const ready = c => c.keywords.filter(w => samples(w).length >= 3);

export function speakPage(id) {
  const c = concept(id);
  if (!c) return null;
  V ??= { id, phase: 'idle' };
  return h`<div class="page narrow"><header><p class="eyebrow"><a href="#/express">Express</a> · ${c.title}</p><h1 tabindex="-1">Say it aloud</h1><p>Explain ${c.title.toLowerCase()} in your own words, as if to a friend.</p></header>
    ${V.phase === 'rec' ? recording() : V.metrics ? result(c) : start(c)}
    <section class="card"><h2>Key words</h2><br><p class="mute">Record each word three times and I can listen for it when you practise. I compare sounds only, so I can miss words or mistake others for them.</p>
      <ul class="list">${c.keywords.map(w => { const n = samples(w).length; return h`<li><div><h3>${w}</h3><p>${n >= 3 ? 'Ready: 3 samples' : `${n} of 3 samples`}</p></div><div class="chips">
        ${n < 3 && h`<button data-do="sample" data-arg="${w}" aria-label="Record ${w}, sample ${n + 1} of 3">Record ${n + 1} of 3</button>`}${n > 0 && h`<button data-do="clearSamples" data-arg="${w}" aria-label="Delete samples of ${w}">Delete samples</button>`}</div></li>`; })}</ul><p id="sample-note" role="status" class="gold-t"></p></section>
    <p class="small mute">Samvaad measures how you spoke. It does not understand what you said and can’t tell whether it was correct.</p></div>`;
}
const start = c => h`<section class="card hot"><p>Not sure how to begin? Say what it is, give an example, then say why it matters.</p><div class="row"><button class="primary" data-do="startTalk">Start recording</button><span class="small mute">Up to ${MAX / 60} minutes. Nothing is kept unless you say so.</span></div></section>`;
const recording = () => h`<section class="card hot"><h2 tabindex="-1" data-focus>Listening…</h2><div class="level" aria-hidden="true"><i></i></div><p id="clock" class="mute">0 seconds</p><button class="primary" data-do="stopTalk">Stop</button></section>`;

function result(c) {
  const m = V.metrics, sec = x => `${x.toFixed(1)} s`;
  if (!m.speaking) return h`<section class="card"><h2 tabindex="-1" data-focus>I couldn’t pick up any speech</h2><br><p>Try moving closer to the microphone, or check that the right one is selected.</p><button class="primary" data-do="again">Try again</button></section>`;
  return h`<section class="card"><h2 tabindex="-1" data-focus>How it sounded</h2>
    <dl class="stats"><div><dt>Talking time</dt><dd>${sec(m.speaking)}</dd></div><div><dt>Pauses over 0.3 s</dt><dd>${m.pauses}</dd></div><div><dt>Longest pause</dt><dd>${m.pauses ? sec(m.longestPause) : 'none'}</dd></div><div><dt>Average volume</dt><dd>${Math.round(m.volume)} dB</dd></div><div><dt>Volume range</dt><dd>${Math.round(m.variation)} dB</dd></div></dl>
    <p class="mute small">Volume is relative to the loudest your microphone can record (0 dB), so compare it only with your own recordings on this device. Pauses aren’t bad: they give people time to think.</p>
    ${V.heard ? h`<h3>Key words I listened for</h3><br>${Object.entries(V.heard).map(([w, r]) => h`<p>“${w}”: ${r.hits ? `something sounded like it about ${plural(r.hits, 'time')}` : 'no close match'}${!r.clear ? '. Your samples of this word vary, or sound close to another key word, so treat this as a guess' : ''}</p>`)}` : h`<p>No key words were checked, because none has 3 samples yet.</p>`}
    <audio controls src="${V.url}"></audio>
    <div class="row">${V.kept ? h`<span class="gold-t">Recording kept on this device.</span><button data-do="unkeep">Delete recording</button>` : h`<button data-do="keep">Keep recording</button>`}<button class="primary" data-do="again">Try again</button><a class="btn" href="#/listen/${c.id}">Explain it to a listener</a></div></section>`;
}
// Samvaad asks in its own words first. The browser then asks as well.
function allowed(next, arg) {
  if (consent) return true;
  dialog('May I use the microphone?', h`<p>I’ll use it only while you’re recording, to measure volume, pauses and talking time and to listen for your key words. The sound is processed on this device and never sent anywhere.</p><p>Your browser will ask you too.</p>`,
    h`<button class="primary" data-do="micYes" data-arg="${next}|${arg ?? ''}">Yes, use it</button><button data-do="closeDialog">Not now</button>`);
  return false;
}
async function begin(view) {
  const rec = await record(v => { const i = $('.level i'); if (i) i.style.width = `${v * 100}%`; });
  if (V !== view) { rec.stop(); return null; } // the student left while the browser was asking
  return rec;
}
export const voiceActions = {
  async micYes(arg, el) { consent = true; $('#dlg').close(); const [next, a] = arg.split('|'); return voiceActions[next](a, el); },
  async startTalk() {
    if (!allowed('startTalk')) return;
    const view = V, rec = await begin(view);
    if (!rec) return;
    Object.assign(V, { rec, phase: 'rec', metrics: null });
    const t0 = Date.now();
    V.timer = setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000), el = $('#clock'); if (el) el.textContent = plural(s, 'second'); if (s >= MAX) $('[data-do=stopTalk]')?.click(); }, 500);
    return true;
  },
  async stopTalk() {
    clearInterval(V.timer);
    const here = V, rec = V.rec, c = concept(V.id), words = ready(c);
    V.rec = null;
    const x = await rec.stop();
    if (V !== here) return;
    Object.assign(V, { rec: null, phase: 'idle', audio: wav(x), metrics: measure(x), kept: false });
    V.url = URL.createObjectURL(new Blob([V.audio], { type: 'audio/wav' }));
    V.heard = words.length && V.metrics.speaking ? spot(x, Object.fromEntries(words.map(w => [w, samples(w).slice(0, 3).map(t => t.frames)]))) : null;
    if (V.metrics.speaking) here.session = await save('speaking_sessions', { kind: 'speak', conceptId: V.id, metrics: V.metrics, dayPart: dayPart(Date.now()), heard: V.heard && Object.fromEntries(Object.entries(V.heard).map(([w, r]) => [w, r.hits])) });
    return true;
  },
  again() { if (V.url) URL.revokeObjectURL(V.url); V = { id: V.id, phase: 'idle' }; return true; },
  async keep() { const here = V; here.session = await save('speaking_sessions', { ...here.session, audio: here.audio }); here.kept = true; return V === here; },
  async unkeep() { const here = V, { audio, ...rest } = here.session; here.session = await save('speaking_sessions', rest); here.kept = false; return V === here; },
  async sample(w) {
    if (V.phase === 'rec' || !allowed('sample', w)) return;
    const view = V, note = $('#sample-note'), rec = await begin(view);
    if (!rec) return;
    V.rec = rec; note.textContent = `Say “${w}” now…`;
    await new Promise(r => setTimeout(r, SAMPLE_MS));
    if (V !== view) return;
    V.rec = null;
    const t = makeTemplate(await rec.stop());
    if (!t) { note.textContent = 'I couldn’t hear one clear word. Try again, a little closer to the microphone.'; return; }
    await save('voice_templates', { word: w, frames: t });
    say(`Sample saved. ${Math.min(3, samples(w).length)} of 3 for ${w}.`);
    return true;
  },
  async clearSamples(w) { for (const t of samples(w)) await remove('voice_templates', t.id); return true; },
};
