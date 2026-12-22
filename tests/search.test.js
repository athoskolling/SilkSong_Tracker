// Tests for js/search.js, written against docs/CONTRACTS.md section 2c. Invented entries only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { searchGuide } from '../js/search.js';

const regions = [
  { id: 'moor', name: 'Grey Moor', order: 1 },
  { id: 'docks', name: 'Low Docks', order: 2 },
];
const entry = (id, name, step, extra = {}) => ({ id, name, step, type: 'tool', regionId: 'moor', how: '', ...extra });
const items = [
  entry('claw', 'Needle Claw', 30),
  entry('clawline', 'Clawline', 40, { type: 'ancestral-art', regionId: 'docks' }),
  entry('eye', "Druid's Eye", 10, { how: 'Trade berries with the hermit.' }),
  entry('shard', 'Mask Shard, Far Wall', 20, { type: 'mask-shard', area: 'Upper Hall' }),
  entry('elan', 'Élan Charm', 50),
];
const all = () => true;
const run = (query, revealed = all) => searchGuide(query, { items, regions }, revealed);
const ids = (result) => result.entries.map((item) => item.id);

test('an empty or blank query finds nothing', () => {
  assert.deepEqual(run(''), { regions: [], entries: [], hidden: 0 });
  assert.deepEqual(run('   '), { regions: [], entries: [], hidden: 0 });
});

test('a name that starts with the query comes before one that only holds it', () => {
  assert.deepEqual(ids(run('claw')), ['clawline', 'claw']);
});

test('case, accents and apostrophes do not matter', () => {
  assert.deepEqual(ids(run('DRUIDS eye')), ['eye']);
  assert.deepEqual(ids(run('druid’s')), ['eye']);
  assert.deepEqual(ids(run('elan')), ['elan']);
});

test('every word must match, in any order, across name, type, Region, Sub-area and how', () => {
  assert.deepEqual(ids(run('shard upper')), ['shard']);
  assert.deepEqual(ids(run('docks ancestral art')), ['clawline']);
  assert.deepEqual(ids(run('hermit')), ['eye']);
  assert.deepEqual(ids(run('shard docks')), []);
});

test('a match in the name ranks above a match elsewhere; ties go by step', () => {
  const more = [entry('b', 'Plain', 1, { how: 'Beside the claw.' }), ...items];
  assert.deepEqual(searchGuide('claw', { items: more, regions }, all).entries.map((i) => i.id), ['clawline', 'claw', 'b']);
  assert.deepEqual(ids(run('moor')), ['eye', 'shard', 'claw', 'elan']);
});

test('Regions are found by name, in guide order', () => {
  assert.deepEqual(run('o').regions.map((r) => r.id), ['moor', 'docks']);
  assert.deepEqual(run('docks').regions.map((r) => r.id), ['docks']);
});

test('entries in Regions that are not revealed are counted, never named', () => {
  const result = run('claw', (regionId) => regionId === 'moor');
  assert.deepEqual(ids(result), ['claw']);
  assert.equal(result.hidden, 1);
});

test('typing the whole name shows a hidden entry: the player already knows it', () => {
  const result = run('Clawline', () => false);
  assert.deepEqual(ids(result), ['clawline']);
  assert.equal(result.hidden, 0);
});

test('the inputs are not changed', () => {
  const before = JSON.stringify(items);
  run('claw');
  assert.equal(JSON.stringify(items), before);
});
