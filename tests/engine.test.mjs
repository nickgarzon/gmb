// Run: node --test tests/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import '../docs/js/strategy-data.js';
import '../docs/js/core.js';
const { BJ } = globalThis;
const c = (...v) => v.map(r => ({ r, s: 0 }));

test('hand totals', () => {
  assert.deepEqual(BJ.hand(c(1, 6)), { t: 17, soft: true });
  assert.deepEqual(BJ.hand(c(1, 6, 13)), { t: 17, soft: false });
  assert.deepEqual(BJ.hand(c(1, 1, 9)), { t: 21, soft: true });
  assert.ok(BJ.isBJ(c(1, 12)) && !BJ.isBJ(c(7, 7, 7)));
});

// Published four to eight deck chart, dealer hits soft 17, DAS, late surrender. Upcards 2..10, A.
const chart = {
  h17: 'S S S S S S S S S Rs', h16: 'S S S S S H H Rh Rh Rh', h15: 'S S S S S H H H Rh Rh', h14: 'S S S S S H H H H H', h13: 'S S S S S H H H H H',
  h12: 'H H S S S H H H H H', h11: 'Dh Dh Dh Dh Dh Dh Dh Dh Dh Dh', h10: 'Dh Dh Dh Dh Dh Dh Dh Dh H H', h9: 'H Dh Dh Dh Dh H H H H H', h8: 'H H H H H H H H H H',
  s20: 'S S S S S S S S S S', s19: 'S S S S Ds S S S S S', s18: 'Ds Ds Ds Ds Ds S S H H H', s17: 'H Dh Dh Dh Dh H H H H H', s16: 'H H Dh Dh Dh H H H H H',
  s15: 'H H Dh Dh Dh H H H H H', s14: 'H H H Dh Dh H H H H H', s13: 'H H H Dh Dh H H H H H',
  p1: 'P P P P P P P P P P', p10: 'S S S S S S S S S S', p9: 'P P P P P S P P S S', p8: 'P P P P P P P P P Rp', p7: 'P P P P P P H H H H',
  p6: 'P P P P P H H H H H', p5: 'Dh Dh Dh Dh Dh Dh Dh Dh H H', p4: 'H H H P P H H H H H', p3: 'P P P P P P H H H H', p2: 'P P P P P P H H H H',
};
test('six deck H17 chart', () => {
  for (const row in chart) assert.equal(BJ.UPS.map(u => BJ.code(BJ.table('strip6ls'), row, u)).join(' '), chart[row], row);
});
test('soft 17 rule changes the known cells', () => {
  const s = BJ.table('high6');
  assert.equal(BJ.code(s, 'h11', 1), 'H'); assert.equal(BJ.code(s, 's18', 2), 'S'); assert.equal(BJ.code(s, 's19', 6), 'S');
  assert.equal(BJ.code(s, 'h15', 1), 'H'); assert.equal(BJ.code(s, 'h17', 1), 'S'); assert.equal(BJ.code(s, 'p8', 1), 'P');
});
test('house edge is in the expected range', () => {
  for (const t of BJ.TABLES) console.log('  ', t.id.padEnd(10), (BJ.edge(t) * 100).toFixed(3) + '%');
  const e = id => BJ.edge(BJ.table(id)) * 100;
  assert.ok(Math.abs(e('strip65') - e('strip6') - 1.36) < 0.03);
  assert.ok(e('strip6') > 0.5 && e('strip6') < 0.7);
});
test('index plays', () => {
  const r = BJ.table('strip6'), L = { H: 1, S: 1, D: 1, P: 1 };
  assert.equal(BJ.withCount(r, c(10, 6), 10, L, 0).act, 'S'); assert.equal(BJ.withCount(r, c(10, 6), 10, L, -1).act, 'H');
  assert.equal(BJ.withCount(r, c(10, 2), 4, L, -1).act, 'H'); assert.equal(BJ.withCount(r, c(10, 2), 4, L, 0).act, 'S');
  assert.equal(BJ.withCount(r, c(10, 2), 6, L, -3).act, 'S'); assert.equal(BJ.withCount(r, c(10, 2), 6, L, -4).act, 'H');
  assert.equal(BJ.withCount(r, c(10, 10), 6, L, 4).act, 'P'); assert.equal(BJ.withCount(r, c(10, 10), 6, L, 3).act, 'S');
  const h = BJ.table('high6'), LS = { ...L, R: 1 };
  assert.equal(BJ.withCount(h, c(10, 5), 10, LS, 0).act, 'R'); assert.equal(BJ.withCount(h, c(10, 5), 10, LS, -1).act, 'H');
  assert.equal(BJ.withCount(h, c(10, 5), 10, { ...L }, 4).act, 'S'); assert.equal(BJ.withCount(h, c(10, 4), 10, LS, 3).act, 'R');
  assert.equal(BJ.withCount(h, c(9, 2), 1, LS, 1).act, 'D'); assert.equal(BJ.withCount(h, c(9, 2), 1, LS, 0).act, 'H');
  assert.equal(BJ.withCount(h, c(10, 6), 10, LS, 5).act, 'R', 'surrender beats standing on 16 against 10');
});
test('full deck counts to zero', () => {
  assert.equal(BJ.newShoe(6).reduce((a, k) => a + BJ.tag(k), 0), 0);
});
