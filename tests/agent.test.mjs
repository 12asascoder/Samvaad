import test from 'node:test';
import assert from 'node:assert/strict';
import { patterns, forget, suggest, laterSlot, newlyDue, duePlans, ics, localDay, dayPart } from '../docs/app/js/agent.js';
import { masteryOf } from '../docs/app/js/engine.js';
import { CONCEPTS } from '../docs/app/js/content.js';

const NOW = +new Date(2026, 5, 10, 16, 0);
const A = (id, o = {}) => ({ id, conceptId: 'hashing', questionId: 'hashing:' + id, kind: 'choice', correct: true, isNew: true, rewards: true, explanationType: 'story', at: NOW - 3600e3, dayPart: 'afternoon', ms: 20000, ...o });
const D = o => { const d = { student: { corrections: {} }, concepts: CONCEPTS, attempts: [], feedback: [], sessions: [], suggestions: [], plans: [], ...o }; d.masteryOf = id => masteryOf(d.attempts, id); return d; };

test('no data, no claims', () => assert.deepEqual(patterns(D()), []));
test('liking and helping are separate patterns and can disagree; every pattern has evidence', () => {
  const p = patterns(D({ attempts: [A(1, { correct: false }), A(2, { correct: false }), A(3)], feedback: [1, 2, 3].map(id => ({ id, explanationType: 'story', answer: 'sense', conceptId: 'hashing', at: NOW, chosenBy: 'student' })) }));
  assert.match(p.find(x => x.id === 'helps:story').text, /1 of 3/);
  assert.match(p.find(x => x.id === 'likes:story').text, /makes sense” 3 times/);
  assert.ok(p.every(x => x.evidence.length));
  assert.ok(!p.some(x => /learner|style/i.test(x.text)));
});
test('deleting a pattern removes the data under it', () => {
  const d = D({ student: { name: 'N', corrections: { 'helps:story': { effect: 'more' } } }, attempts: [A(1)], feedback: [{ id: 5, explanationType: 'story' }] });
  const f = forget('helps:story', d);
  assert.equal(f.attempts[0].explanationType, null); assert.equal(f.attempts[0].correct, true); assert.deepEqual(f.student.corrections, {});
  assert.deepEqual(forget('likes:story', d).remove.feedback, [5]);
  assert.equal(forget('told:name', d).student.name, '');
  const t = forget('habits:time', d).attempts[0]; assert.equal(t.dayPart, null); assert.equal(new Date(t.at).getHours(), 0);
  assert.deepEqual(forget('mastery:hashing', d).remove.attempts, [1]);
});
test('suggestions: one at a time, with a reason, weakest idea first', () => {
  assert.equal(suggest(D(), NOW).key, 'learn:complexity');
  const s = suggest(D({ attempts: [A(1, { correct: false })] }), NOW);
  assert.equal(s.key, 'review:hashing'); assert.match(s.reason, /1 of your 1 checked answer /);
});
test('a dismissed suggestion stays away that day and may return the next', () => {
  const dismissed = D({ suggestions: [{ key: 'learn:complexity', day: localDay(NOW), status: 'dismissed' }] });
  assert.notEqual(suggest(dismissed, NOW)?.key, 'learn:complexity');
  assert.equal(suggest(dismissed, NOW + 864e5).key, 'learn:complexity');
  assert.notEqual(suggest(D({ plans: [{ key: 'learn:complexity', status: 'planned' }] }), NOW)?.key, 'learn:complexity');
});
test('strong ideas lead to speaking, then listeners, then a refresh after a gap', () => {
  const attempts = [A(1), A(2), A(3)];
  assert.equal(suggest(D({ attempts }), NOW).key, 'speak:hashing');
  assert.equal(suggest(D({ attempts, sessions: [{ kind: 'speak', conceptId: 'hashing' }] }), NOW).key, 'perspective:hashing');
  assert.equal(suggest(D({ attempts }), NOW + 5 * 864e5).key, 'refresh:hashing');
});
test('suggestions are for now, whenever the student is on their device', () => {
  const s = suggest(D(), NOW); assert.equal(s.startsAt, NOW);
  for (const m of [0, 29, 30, 59]) { const gap = laterSlot(+new Date(2026, 5, 10, 23, m)) - +new Date(2026, 5, 10, 23, m); assert.ok(gap >= 60 * 6e4 && gap <= 90 * 6e4); }
});
test('each due plan alerts once', () => assert.deepEqual(newlyDue([{ id: 1, status: 'planned', startsAt: 1 }, { id: 2, status: 'planned', startsAt: 1, notified: true }], NOW).map(p => p.id), [1]));
test('due reminders', () => assert.deepEqual(duePlans([{ id: 1, status: 'planned', startsAt: NOW - 1 }, { id: 2, status: 'planned', startsAt: NOW + 1 }, { id: 3, status: 'done', startsAt: 0 }], NOW).map(p => p.id), [1]));
test('.ics file: CRLF, folding by bytes, escaping, local times', () => {
  const x = ics({ uid: 'u1', startsAt: +new Date(2026, 5, 10, 18, 30), minutes: 45, title: 'Learn: ' + 'ध्वनि, sound; '.repeat(10) }, NOW);
  assert.ok(x.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n') && x.endsWith('END:VCALENDAR\r\n'));
  assert.ok(!/[^\r]\n/.test(x)); assert.match(x, /DTSTART:20260610T183000\r/); assert.match(x, /DTEND:20260610T191500\r/); assert.match(x, /DTSTAMP:\d{8}T\d{6}Z\r/);
  for (const l of x.split('\r\n')) assert.ok(Buffer.byteLength(l) <= 75, l);
  assert.ok(x.replace(/\r\n /g, '').includes('ध्वनि\\, sound\\; '));
});
test('parts of the day', () => assert.deepEqual([3, 9, 14, 18, 22].map(h => dayPart(new Date(2026, 1, 1, h))), ['night', 'morning', 'afternoon', 'evening', 'night']));
