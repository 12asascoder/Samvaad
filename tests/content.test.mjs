import test from 'node:test';
import assert from 'node:assert/strict';
import { CONCEPTS, TYPES, LISTENERS } from '../docs/app/js/content.js';
import { contentRows, TABLES } from '../docs/app/js/db.js';
import { mockRows } from '../docs/app/js/seed.js';

test('10 concepts, each with 4 explanations, 5 questions, 3 listeners, key words and facts', () => {
  assert.equal(CONCEPTS.length, 10);
  for (const c of CONCEPTS) {
    assert.deepEqual(Object.keys(c.explanations), TYPES, c.id);
    assert.equal(c.questions.length, 5, c.id);
    assert.equal(c.questions.filter(q => q.kind === 'typed').length, 1, c.id);
    assert.deepEqual(Object.keys(c.listeners), Object.keys(LISTENERS));
    assert.equal(c.keywords.length, 3);
    assert.ok(c.facts.length >= 6 && c.idea);
    assert.ok(c.explanations.diagram.caption.length > 40, 'diagram has a text alternative');
    assert.ok(!/NaN|undefined/.test(c.explanations.diagram.svg), c.id);
  }
});
test('choice questions are well formed and right answers are not all in one position', () => {
  const pos = [0, 0, 0, 0];
  for (const c of CONCEPTS) for (const q of c.questions.filter(q => q.kind === 'choice')) {
    assert.equal(new Set(q.options).size, 4, q.prompt);
    assert.ok(q.options[q.answer] && q.why);
    pos[q.answer]++;
  }
  assert.ok(Math.min(...pos) >= 8, String(pos));
});
test('every listener path reaches the end, has a real branch, and no dead links', () => {
  for (const c of CONCEPTS) for (const [k, l] of Object.entries(c.listeners)) {
    const walk = (id, depth) => {
      const n = l.nodes[id];
      assert.ok(n?.says && depth < 6, `${c.id}/${k}/${id}`);
      if (!n.options.length) return assert.equal(id, 'end');
      n.options.forEach(o => { assert.ok(o.say); walk(o.to, depth + 1); });
    };
    walk(l.start, 0);
    assert.equal(l.nodes.a.options.length, 2); assert.equal(l.nodes.b.options.length, 2);
    assert.ok(l.need);
  }
});
test('database rows match the requested tables', () => {
  const r = contentRows();
  assert.equal(r.concepts.length, 10); assert.equal(r.explanations.length, 40); assert.equal(r.questions.length, 50);
  for (const t of ['students', 'concepts', 'explanations', 'questions', 'attempts', 'mastery', 'speaking_sessions', 'feedback', 'suggestions', 'plans']) assert.ok(t in TABLES, t);
});
test('mock students are labelled, deterministic and flagged on every row', () => {
  const a = mockRows();
  assert.deepEqual(a, mockRows());
  assert.ok(a.students.every(s => /mock/.test(s.name) && s.id.startsWith('mock-')));
  for (const rows of Object.values(a)) assert.ok(rows.every(r => r.isMock === true));
});
