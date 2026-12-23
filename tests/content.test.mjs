// Checks the texts: each explanation must agree with the play, for every set of rules.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.matchMedia = () => ({ matches: false });
globalThis.localStorage = { getItem: () => null, setItem() {} };
for (const f of ['strategy-data', 'core', 'players', 'games', 'store', 'ui', 'content', 'charts']) await import(`../docs/js/${f}.js`);
const { BJ } = globalThis, rows = [...BJ.HARD, ...BJ.SOFT, ...BJ.PAIR];
const sets = BJ.TABLES.slice();
for (const decks of [1, 2, 6, 8]) for (const h17 of [true, false]) for (const das of [true, false]) for (const ls of [true, false]) for (const peek of [true, false]) sets.push(BJ.normRules({ id: 'x', decks, h17, das, ls, peek, rsa: false, pay: 1.5 }));
const says = { H: /\bhit\b/i, S: /\bstand\b/i, D: /\bdouble\b/i, P: /\bsplit\b/i, R: /\bsurrender\b/i };

test('each explanation names the correct play', () => {
  for (const t of sets) for (const row of rows) for (const up of BJ.UPS) for (const legal of [{ D: 1, P: 1, R: 1 }, {}]) {
    if (row[0] === 'p' && !legal.P) continue;
    const code = BJ.code(t, row, up), act = BJ.resolve(code, legal), text = BJ.why(t, row, up, code, act), id = `${BJ.ruleTag(t)} ${row} ${up} ${code}: ${text}`;
    assert.ok(says[act].test(text) || /Soft 19 is strong|exception/.test(text), id);
    assert.ok(!/nothing|undefined|NaN/.test(text), id);
    for (const [a, v] of [['P', 'split'], ['D', 'double']]) if (act !== a) assert.ok(!new RegExp(`^Always ${v}`).test(text), id);
  }
});
test('every lesson builds for every set of rules', () => {
  const real = BJ.store.rules;
  for (const t of sets) {
    BJ.store.rules = () => t;
    for (const l of BJ.LEVELS) for (const s of l.lesson(t)) assert.ok(!/nothing|undefined|NaN|\[object/.test(s.h + s.p + (s.v || '')), `${BJ.ruleTag(t)} ${l.id} ${s.h}: ${s.p}`);
  }
  BJ.store.rules = real;
});
test('every question has one correct answer among its choices', () => {
  const real = BJ.store.rules; BJ.seed(77);
  for (const t of BJ.TABLES) {
    BJ.store.rules = () => t;
    for (const l of BJ.LEVELS.filter(x => x.pool)) for (const it of l.pool(t)) {
      const q = it.q(), id = `${t.id} ${it.key}`;
      assert.equal(q.key, it.key, id); assert.ok(q.why && q.ask, id); if (q.scene) assert.ok(!/undefined|NaN/.test(q.scene('practice')), id);
      if (q.opts) { assert.equal(q.opts.filter(o => o.v === q.ans && !o.off).length, 1, id); assert.equal(new Set(q.opts.map(o => o.t)).size, q.opts.length, id); }
      assert.ok(BJ.fromKey(it.key), `review of ${id}`);
    }
  }
  BJ.store.rules = real;
});
test('a streak counts calendar days, also when the clock changes', () => {
  const S = BJ.store.s, d = new Date(); d.setHours(12, 0, 0, 0);
  for (let i = 0; i < 400; i++) { S.days[BJ.store.dayKey(d.getTime())] = { n: 30, ok: 30 }; d.setDate(d.getDate() - 1); }
  assert.equal(BJ.store.streak(), 400);
  S.prefs.goal = 60; S.table = 'dd'; BJ.store.reset();
  assert.equal(BJ.store.streak(), 0); assert.equal(BJ.store.s.prefs.goal, 60); assert.equal(BJ.store.s.table, 'dd');
});
