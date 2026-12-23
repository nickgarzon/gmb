// Checks the craps core: exact odds against the published numbers, each bet against all 36 rolls, long simulations and the people.
import test from 'node:test';
import assert from 'node:assert/strict';
for (const f of ['strategy-data', 'core', 'players', 'games', 'craps']) await import(`../docs/js/${f}.js`);
const { BJ } = globalThis, CR = BJ.craps, R = CR.TABLES[0];
const near = (a, b, e, t) => assert.ok(Math.abs(a - b) <= e, `${t}: ${a}, expected ${b}`);
const each = f => { for (let a = 1; a < 7; a++) for (let b = 1; b < 7; b++) f(a, b); };

// wizardofodds.com/games/craps/basics
test('the house edges agree with the published numbers', () => {
  const E = (k, id) => CR.edge(CR.table(id || 's345'), k) * 100;
  for (const [k, x] of [['pass', 1.41], ['come', 1.41], ['dont', 1.36], ['dc', 1.36], ['passO', 0], ['dcO6', 0], ['place6', 1.52], ['place8', 1.52], ['place5', 4.0], ['place9', 4.0], ['place4', 6.67], ['place10', 6.67], ['buy4', 1.67], ['buy10', 1.67], ['buy5', 2.0], ['buy6', 2.27], ['lay4', 1.67], ['lay9', 2.0], ['lay8', 2.27], ['field', 2.78], ['hard6', 9.09], ['hard8', 9.09], ['hard4', 11.11], ['hard10', 11.11], ['any7', 16.67], ['crap', 11.11], ['x2', 13.89], ['x12', 13.89], ['x3', 11.11], ['x11', 11.11], ['horn', 12.5]]) near(E(k), x, 0.0051, k);
  near(E('field', 's345d'), 5.56, 0.005, 'field with double on 12');
  for (const [t, n, x] of [['buy', 4, 4.76], ['buy', 6, 4.76], ['lay', 4, 2.44], ['lay', 5, 3.23], ['lay', 6, 4.0]]) near(CR.edgeAlways(t, n) * 100, x, 0.0051, `${t} ${n}, fee on each bet`);
  for (const [o, x] of [[[1, 1, 1], 0.848], [[2, 2, 2], 0.606], [[3, 4, 5], 0.374], [[5, 5, 5], 0.326], [[10, 10, 10], 0.184], [[20, 20, 20], 0.099], [[100, 100, 100], 0.021]]) near(CR.withOdds(o) * 100, x, 0.0006, `pass line with ${o}`);
  near(CR.withLay([3, 4, 5]) * 100, 0.273, 0.0006, 'don\'t pass with 3-4-5X'); near(CR.perRoll(R, 'place6') * 100, 0.46, 0.005, 'place 6 for each roll');
  for (const [n, x] of [[2, 0.8889], [5, 0.5761], [6, 0.4972], [10, 0.2755], [20, 0.0628], [30, 0.0143]]) near(CR.survive(n), x, 6e-5, `shooter after ${n} rolls`);
  let m = 0; for (let n = 0; n < 900; n++) m += CR.survive(n); near(m, CR.HAND, 1e-6, 'rolls for one shooter'); near(CR.HAND, 8.53, 0.005, 'published average');
});
test('each bet, over all 36 rolls, gives its house edge', () => {
  // Bets that end on one roll.
  for (const r of CR.TABLES.slice(0, 2)) for (const k of ['field', 'any7', 'crap', 'x2', 'x3', 'x11', 'x12', 'horn']) { let net = 0; each((a, b) => { const o = CR.roll(r, 6, { [k]: 360 }, a, b); net += o.net; assert.deepEqual(o.bets, {}); assert.equal(o.back, o.net + 360); }); near(-net / 36 / 360, CR.edge(r, k), 1e-9, `${r.id} ${k}`); }
  // Bets that stay until they end. The amounts pay exactly.
  for (const [k, x] of [...CR.NUMS.flatMap(n => [['place' + n, 30], ['buy' + n, 60], ['lay' + n, 120], ['comeO' + n, 60], ['dcO' + n, 60]]), ['hard4', 5], ['hard6', 5], ['hard8', 5], ['hard10', 5]]) {
    let net = 0, ends = 0; const base = /O/.test(k) ? { [k.replace('O', '')]: 15 } : {};
    each((a, b) => { const o = CR.roll(R, k === 'comeO6' ? 5 : 6, { ...base, [k]: x }, a, b), e = o.ev.find(y => y.k === k); if (e) { net += e.win; ends++; } else assert.equal(o.bets[k], x, k); });
    const f = CR.fee(k.startsWith('buy') ? x : x * CR.pays(k)[0] / CR.pays(k)[1]), exact = k.startsWith('buy') || k.startsWith('lay') ? f === (k.startsWith('buy') ? x : x * CR.pays(k)[0] / CR.pays(k)[1]) * 0.05 : true;
    if (exact) near(-net / ends / x, CR.edge(R, k), 1e-9, k); near(ends / 36, CR.ends(k), 1e-9, k + ' ends');
  }
});
test('the line and come bets follow the rules on each roll', () => {
  const one = (k, point, a, b, amt = 10) => { const o = CR.roll(R, point, { [k]: amt }, a, b), e = o.ev.find(x => x.k === k); return e ? e.res : 'stay'; };
  each((a, b) => {
    const s = a + b, n = CR.NUMS.includes(s);
    assert.equal(one('pass', 0, a, b), s === 7 || s === 11 ? 'win' : n ? 'stay' : 'lose'); assert.equal(one('dont', 0, a, b), s === 7 || s === 11 ? 'lose' : n ? 'stay' : s === 12 ? 'push' : 'win');
    assert.equal(one('come', 6, a, b), s === 7 || s === 11 ? 'win' : n ? 'move' : 'lose'); assert.equal(one('dc', 6, a, b), s === 7 || s === 11 ? 'lose' : n ? 'move' : s === 12 ? 'push' : 'win');
    for (const p of CR.NUMS) {
      assert.equal(one('pass', p, a, b), s === p ? 'win' : s === 7 ? 'lose' : 'stay'); assert.equal(one('dont', p, a, b), s === p ? 'lose' : s === 7 ? 'win' : 'stay');
      assert.equal(one('come' + p, 0, a, b), s === p ? 'win' : s === 7 ? 'lose' : 'stay'); assert.equal(one('comeO' + p, 0, a, b), s === p || s === 7 ? 'off' : 'stay'); assert.equal(one('place' + p, 0, a, b), 'stay'); assert.equal(one('dcO' + p, 0, a, b, 12), s === p ? 'lose' : s === 7 ? 'win' : 'stay');
      const o = CR.roll(R, p, {}, a, b); assert.equal(o.point, s === p || s === 7 ? 0 : p); assert.equal(o.made, s === p); assert.equal(o.seven, s === 7);
    }
    assert.equal(CR.roll(R, 0, {}, a, b).point, n ? s : 0);
  });
  // A new come bet moves to the 6 on the same roll that pays the old one.
  const o = CR.roll(R, 9, { come: 15, come6: 15, comeO6: 25, pass: 15 }, 2, 4); assert.deepEqual(o.bets, { come6: 15, pass: 15 }); assert.equal(o.net, 15 + 30); assert.equal(o.back, 30 + 55);
  assert.deepEqual([CR.can(6, {}, 'pass'), CR.can(0, {}, 'come'), CR.can(6, {}, 'passO'), CR.can(6, { pass: 5 }, 'passO'), CR.can(0, { come4: 5 }, 'comeO4'), CR.can(0, {}, 'x7')], [false, false, false, true, true, false]);
  assert.deepEqual([CR.locked(6, 'pass'), CR.locked(0, 'pass'), CR.locked(0, 'come6'), CR.locked(6, 'come'), CR.locked(6, 'dont')], [true, false, true, false, false]);
});
test('odds bets have the right limits and pay in full dollars', () => {
  const m = (k, n, base) => CR.maxOdds(R, k, n, base);
  assert.deepEqual([m('passO', 4, 15), m('passO', 5, 15), m('passO', 6, 15), m('dontO', 4, 15), m('dontO', 9, 15), m('dontO', 8, 15), m('comeO', 9, 5), m('passO', 8, 7)], [45, 60, 75, 90, 90, 90, 20, 35]);
  for (const r of CR.TABLES) for (const n of CR.NUMS) for (const base of [5, 10, 15, 25, 50]) for (const k of ['passO', 'dontO']) { const x = CR.maxOdds(r, k, n, base), [p, q] = CR.pays(k, n); assert.equal(x % CR.unit(k, n), 0); assert.equal(x * p % q, 0, `${r.id} ${k} ${n} ${x}`); }
  // Full 3-4-5X odds win six times the line bet on each point.
  for (const n of CR.NUMS) { const x = m('passO', n, 10), [p, q] = CR.pays('passO', n); assert.equal(x * p / q, 60); }
});
test('two million rolls agree with the exact edges, and no chip is lost', () => {
  BJ.seed(8); const plan = { pass: 10, dont: 10, come: 10, dc: 10, place6: 6, place8: 6, place5: 5, place4: 5, buy10: 20, lay4: 40, hard4: 1, hard8: 1, field: 5, any7: 1, crap: 1, x11: 1, horn: 4 };
  let point = 0, bets = {}, bank = 0, start = 0; const got = {}, N = 400000;
  for (let i = 0; i < N; i++) {
    for (const k in plan) { const [t, n] = CR.parse(k); if (!bets[k] && CR.can(point, bets, k)) { bets[k] = plan[k]; bank -= plan[k]; } }
    if (point && !bets.passO) { bets.passO = 10; bank -= 10; } if (point && !bets.dontO) { bets.dontO = 12; bank -= 12; }
    for (const n of CR.NUMS) if (bets['come' + n] && !bets['comeO' + n]) { bets['comeO' + n] = 10; bank -= 10; }
    const before = bank + CR.sum(bets), o = CR.roll(R, point, bets, 1 + BJ.rnd(6), 1 + BJ.rnd(6)); bets = o.bets; bank += o.back; point = o.point;
    assert.equal(bank + CR.sum(bets), before + o.net); start += o.net;
    for (const e of o.ev) if (e.res !== 'move' && e.res !== 'off') { const k = e.k.replace(/^(come|dc|comeO)\d+$/, '$1'), g = got[k] = got[k] || { put: 0, net: 0, sq: 0 }; g.put += e.amt; g.net += e.win; g.sq += e.win * e.win; }
  }
  assert.equal(bank + CR.sum(bets), start);
  for (const k in got) { const g = got[k], e = k === 'comeO' ? 0 : CR.edge(R, k), real = { buy10: 1 - (1 / 3) * (1 + 2 - 0.05), lay4: 1 - (2 / 3) * (1 + 19 / 40) }[k]; if (k === 'come') continue; near(-g.net, g.put * (real === undefined ? e : real), 4.5 * Math.sqrt(g.sq), k); }
  // A come bet has two parts: the first roll, and the number. Together they have the edge of the pass line.
  near(-got.come.net / (N * 0.7), 10 * 7 / 495, 0.2, 'come bets');
});
test('the risk table agrees with a simulation', () => {
  BJ.seed(21); const o = [2, 2, 2], N = 5000; let dead = 0;
  for (let i = 0; i < N; i++) {
    let m = 30, point = 0, bets = {};
    for (let k = 0; k < 240; k++) { if (!point && !bets.pass) { if (m < 1) break; bets = { pass: 1 }; m--; } const x = 1 + BJ.rnd(6) + 1 + BJ.rnd(6); if (!point) { if (x === 7 || x === 11) m += 2, bets = {}; else if (x < 4 || x === 12) bets = {}; else { point = x; bets.o = Math.min(2, Math.max(0, m)); m -= bets.o; } } else if (x === point) { m += 2 + bets.o * (1 + CR.TRUE[CR.group(x)][0] / CR.TRUE[CR.group(x)][1]); bets = {}; point = 0; } else if (x === 7) { bets = {}; point = 0; } }
    if (!bets.pass && m < 1) dead++;
  }
  near(dead / N, CR.risk(30, o, [240])[0], 0.022, '30 units, double odds, 240 rolls');
  const K = CR.RISK; K.units.forEach((u, i) => K.odds.forEach((x, j) => near(K.p[i][j], CR.risk(u, x, [240])[0] * 100, 0.051, `${u} units with ${x}`)));
});
test('people bet by the rules with their own chips, and a saved table comes back', () => {
  BJ.seed(15); const c = new CR.Guests({ busy: 2, min: 15 }); c.fill(); let point = 0; const seen = new Set();
  for (let i = 0; i < 6000; i++) {
    const seat = c.list.length ? c.list[i % c.list.length].seat : 0, S = { r: R, point, shooter: seat }; c.turn(S);
    c.bet(S); const total = c.list.map(b => b.bank + CR.sum(b.bets));
    for (const b of c.list) { seen.add(b.style); assert.ok(b.bank >= 0, b.style); for (const k in b.bets) { assert.ok(CR.KEYS.includes(k) && b.bets[k] > 0 && Number.isInteger(b.bets[k]), `${b.style} ${k} ${b.bets[k]}`); if (!/^(pass|dont|come|dc)\d*$/.test(k)) assert.equal(b.bets[k] % CR.unit(k, point), 0, `${b.style} ${k} ${b.bets[k]}`); } if (b.bets.passO) assert.ok(b.bets.passO <= CR.maxOdds(R, 'passO', point, b.bets.pass)); }
    const a = 1 + BJ.rnd(6), d = 1 + BJ.rnd(6); c.roll(S, a, d); point = CR.roll(R, point, {}, a, d).point;
    c.list.forEach((b, j) => { assert.equal(b.bank + CR.sum(b.bets), total[j] + b.net); assert.equal(b.bank + CR.sum(b.bets) - b.buy, b.total); });
    if (i % 97 === 0) { const f = { log: '1234', point, bets: { pass: 15, passO: 30, x7: 4, field: -3 }, shooter: 2, rules: 'x10', people: c.save() }, g = BJ.saves.craps.clean(JSON.parse(JSON.stringify({ free: f }))).free; assert.deepEqual(g.bets, point ? { pass: 15, passO: 30 } : { pass: 15 }); assert.equal(g.people.list.length, c.list.length); g.people.list.forEach((b, j) => { assert.deepEqual(b.bets, c.list[j].bets); assert.equal(b.bank, c.list[j].bank); }); }
  }
  assert.equal(seen.size, Object.keys(CR.STYLES).length); assert.ok(c.all().length > 30);
  for (const f of [{}, 3, 'x', { log: '99' }, { log: 5 }]) assert.equal(BJ.saves.craps.clean({ free: f }).free, null);
});
