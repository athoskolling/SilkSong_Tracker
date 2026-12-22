// Tests for js/endings.js, written against docs/CONTRACTS.md section 2b. Fixtures are small invented objects
// (ids like bind, snare, dive) so the whole situation sits next to the assertion. Nothing here reads data/.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { endingStates, closedEntries, choiceAt } from '../js/endings.js';
import { nextStep, holdingYouUp } from '../js/requirements.js';

const task = (id, step, requires = [], extra = {}) => ({ id, step, requires, kind: 'task', regionId: 'r1', ...extra });
const done = (...ids) => new Set(ids);
const regions = [{ id: 'r1', order: 1, requires: [] }];

// Two early Endings that a third closes, and a last one after it: the shape of the real case.
const items = [
  task('tower', 1),
  task('bind', 2, ['tower'], { missable: true }),
  task('curse', 3, ['tower'], { missable: true }),
  task('snare', 4, ['tower']),
  task('dive', 5, ['snare']),
];
const endings = [
  { id: 'end-dive', name: 'Dive', conditions: ['dive'], locksOut: [] },
  { id: 'end-bind', name: 'Bind', conditions: ['bind'], locksOut: [] },
  { id: 'end-curse', name: 'Curse', conditions: ['curse'], locksOut: [] },
  { id: 'end-snare', name: 'Snare', conditions: ['snare'], locksOut: ['end-bind', 'end-curse'] },
];
const statesOf = (doneSet, list = endings, entries = items) =>
  Object.fromEntries(endingStates(list, doneSet, entries, regions).map((e) => [e.id, e]));

test('endingStates: route order of the last condition, not file order', () => {
  assert.deepEqual(endingStates(endings, done(), items, regions).map((e) => e.id), ['end-bind', 'end-curse', 'end-snare', 'end-dive']);
});

test('endingStates: a new run has every Ending open, with everything it needs listed in step order', () => {
  const s = statesOf(done());
  assert.equal(s['end-dive'].state, 'open');
  assert.equal(s['end-dive'].available, false);
  assert.deepEqual(s['end-dive'].missing, ['tower', 'snare', 'dive']);
});

test('endingStates: available once only its own conditions are left', () => {
  const s = statesOf(done('tower'));
  assert.equal(s['end-bind'].available, true);
  assert.deepEqual(s['end-bind'].missing, ['bind']);
  assert.equal(s['end-dive'].available, false);
});

test('endingStates: closes lists only the open Endings that reaching it would close', () => {
  assert.deepEqual(statesOf(done('tower'))['end-snare'].closes, ['end-bind', 'end-curse']);
  assert.deepEqual(statesOf(done('tower', 'bind'))['end-snare'].closes, ['end-curse']);
  assert.deepEqual(statesOf(done('tower', 'bind', 'snare'))['end-snare'].closes, []);
});

test('endingStates: a reached Ending closes the ones it locks out and names itself', () => {
  const s = statesOf(done('tower', 'snare'));
  assert.equal(s['end-snare'].state, 'reached');
  assert.equal(s['end-bind'].state, 'closed');
  assert.deepEqual(s['end-bind'].closedBy, ['end-snare']);
  assert.equal(s['end-bind'].available, false);
  assert.equal(s['end-dive'].state, 'open');
});

test('endingStates: an Ending already reached stays reached after another closes it', () => {
  const s = statesOf(done('tower', 'bind', 'snare'));
  assert.equal(s['end-bind'].state, 'reached');
  assert.deepEqual(s['end-bind'].closedBy, []);
});

test('endingStates: every condition must be done; an Ending with no conditions is never reached', () => {
  const two = [{ id: 'both', name: 'Both', conditions: ['bind', 'curse'], locksOut: [] }, { id: 'none', name: 'None', conditions: [], locksOut: [] }];
  assert.equal(statesOf(done('tower', 'bind'), two).both.state, 'open');
  assert.equal(statesOf(done('tower', 'bind', 'curse'), two).both.state, 'reached');
  assert.equal(statesOf(done(), two).none.state, 'open');
});

test('endingStates: an unknown condition id throws', () => {
  assert.throws(() => endingStates([{ id: 'x', name: 'X', conditions: ['nope'], locksOut: [] }], done(), items, regions), /nope/);
});

test('closedEntries: the missable conditions of closed Endings that are not done', () => {
  assert.deepEqual([...closedEntries(endings, done('tower'), items)], []);
  assert.deepEqual([...closedEntries(endings, done('tower', 'snare'), items)], ['bind', 'curse']);
  assert.deepEqual([...closedEntries(endings, done('tower', 'bind', 'snare'), items)], ['curse']);
});

test('closedEntries: a condition that is not missable, or that an open Ending also needs, stays', () => {
  const plain = items.map((i) => (i.id === 'bind' ? { ...i, missable: false } : i));
  assert.deepEqual([...closedEntries(endings, done('tower', 'snare'), plain)], ['curse']);
  const shared = [...endings, { id: 'end-other', name: 'Other', conditions: ['curse', 'dive'], locksOut: [] }];
  assert.deepEqual([...closedEntries(shared, done('tower', 'snare'), items)], ['bind']);
});

test('closedEntries with nextStep: the Route goes on past a fight the run has closed', () => {
  const marked = done('tower', 'snare');
  assert.equal(nextStep(marked, items, regions), 'bind'); // what the Route said before
  const settled = new Set([...marked, ...closedEntries(endings, marked, items)]);
  assert.equal(nextStep(settled, items, regions), 'dive');
  assert.deepEqual(holdingYouUp(settled, items, regions), []);
});

test('choiceAt: the entry that completes an Ending which would close open ones', () => {
  assert.deepEqual(choiceAt('snare', endings, done('tower')), ['end-bind', 'end-curse']);
  assert.deepEqual(choiceAt('snare', endings, done('tower', 'bind')), ['end-curse']);
  assert.deepEqual(choiceAt('snare', endings, done('tower', 'bind', 'curse')), []);
  assert.deepEqual(choiceAt('snare', endings, done('tower', 'snare')), []);
  assert.deepEqual(choiceAt('bind', endings, done('tower')), []);
});

test('choiceAt: with two conditions only the last one left is the choice', () => {
  const two = [{ id: 'a', name: 'A', conditions: ['snare', 'dive'], locksOut: ['b'] }, { id: 'b', name: 'B', conditions: ['bind'], locksOut: [] }];
  assert.deepEqual(choiceAt('snare', two, done('tower')), []);
  assert.deepEqual(choiceAt('dive', two, done('tower', 'snare')), ['b']);
});

test('nothing is changed: the inputs stay as they were', () => {
  const before = JSON.stringify([endings, items]);
  const marked = done('tower', 'snare');
  endingStates(endings, marked, items, regions);
  closedEntries(endings, marked, items);
  assert.equal(JSON.stringify([endings, items]), before);
  assert.deepEqual([...marked], ['tower', 'snare']);
});
