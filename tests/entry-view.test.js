// What a row says and what comes next once an Ending has closed other entries (docs/CONTRACTS.md section 2b),
// and lists of names that hold commas themselves (section 5, "Needs lines on every page").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildGuide, readRun, makeEntryView } from '../js/entry-view.js';
import { joinNames, listWithMore, needsText } from '../js/render.js';

const entry = (id, step, extra = {}) => ({ id, name: id, kind: 'task', type: 'boss', regionId: 'r', how: 'h', requires: [], step, source: 'https://example.invalid/', ...extra });
const guide = buildGuide({
  sample: false,
  regions: [{ id: 'r', name: 'R', order: 1, summary: '', requires: [] }],
  items: [entry('first', 10, { missable: true, missableNote: 'n' }), entry('second', 20), entry('after', 30, { requires: ['second'] })],
  endings: [
    { id: 'end-a', name: 'A', conditions: ['first'], locksOut: [], source: 'https://example.invalid/' },
    { id: 'end-b', name: 'B', conditions: ['second'], locksOut: ['end-a'], source: 'https://example.invalid/' },
  ],
});

test('an entry an Ending closed is never next on the route', () => {
  assert.equal(readRun(guide, new Set(), null).nextId, 'first');
  assert.equal(readRun(guide, new Set(['second']), null).nextId, 'after');
});

test('a closed entry is not done, not available and has no Needs line', () => {
  const row = makeEntryView(guide.itemsById.get('first'), guide, readRun(guide, new Set(['second']), null));
  assert.deepEqual([row.closed, row.done, row.available, row.needs], [true, false, false, null]);
});

test('the step that closes an Ending carries a choice, until it is done or there is nothing left to close', () => {
  const choice = (done) => makeEntryView(guide.itemsById.get('second'), guide, readRun(guide, new Set(done), null)).choice;
  assert.equal(choice([]).count, 1);
  assert.equal(choice(['second']), null);
  assert.equal(choice(['first']), null);
});

test('names without commas keep the plain list', () => {
  assert.equal(joinNames(['A', 'B', 'C']), 'A, B and C');
  assert.equal(listWithMore(['A', 'B', 'C', 'D'], 3), 'A, B, C and 1 more');
});

test('names with commas are separated by semicolons', () => {
  assert.equal(joinNames(['Lace, The Cradle', 'Silk and Soul']), 'Lace, The Cradle; and Silk and Soul');
  assert.equal(joinNames(['Mask Shard, Far Wall']), 'Mask Shard, Far Wall');
  assert.match(needsText(['Lace, The Cradle', 'B', 'C', 'D'], 6), /^Needs Lace, The Cradle; B; C; and 1 more/);
});
