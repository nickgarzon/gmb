// Checks the baccarat core: exact odds against the published numbers, the drawing rules, the payouts, the score board and the people.
import test from 'node:test';
import assert from 'node:assert/strict';
for (const f of ['strategy-data', 'core', 'players', 'games', 'bac']) await import(`../docs/js/${f}.js`);
const { BJ } = globalThis, BC = BJ.bac;
const near = (a, b, e, t) => assert.ok(Math.abs(a - b) <= e, `${t}: ${a}, expected ${b}`);

// wizardofodds.com/games/baccarat/basics
test('the odds agree with the published numbers', () => {
  const o = BC.odds(8);
  near(o.B, 0.458597, 5e-7, 'Banker wins'); near(o.P, 0.446247, 5e-7, 'Player wins'); near(o.T, 0.095156, 5e-7, 'Tie');
  for (const [n, x] of [[4, 0.378868], [5, 0.303444], [6, 0.317687]]) near(o.cards[n], x, 1e-6, n + ' cards');
  const E = (id, k) => BC.edge(BC.table(id), k) * 100;
  for (const [id, k, x] of [['comm', 'B', 1.0579], ['comm', 'P', 1.2351], ['comm', 'T', 14.3596], ['comm', 'PP', 10.3614], ['comm', 'BP', 10.3614], ['comm6', 'B', 1.0558], ['comm6', 'P', 1.2374], ['comm6', 'T', 14.4382], ['comm6', 'PP', 11.2540], ['half', 'B', 1.458]]) near(E(id, k), x, 6e-4, `${id} ${k}`);
  for (const [id, k, x] of [['ez', 'B', 1.02], ['ez', 'D7', 7.61], ['ez', 'P8', 10.19], ['half', 'S6', 29.98]]) near(E(id, k), x, 0.006, `${id} ${k}`);
  near(BC.bonusEdge(8, 'P') * 100, 2.65, 0.006, 'Dragon Bonus on Player'); near(BC.bonusEdge(8, 'B') * 100, 9.37, 0.006, 'Dragon Bonus on Banker');
  near(BC.sd(BC.table('comm'), 'B'), 0.93, 0.005, 'swing on Banker'); near(BC.sd(BC.table('comm'), 'P'), 0.95, 0.005, 'swing on Player'); near(BC.sd(BC.table('comm'), 'T'), 2.64, 0.005, 'swing on Tie');
});
test('the drawing rules agree with the casino table', () => {
  // One line for each Banker total: the Player's third cards on which the Banker draws.
  const T = ['0123456789', '0123456789', '0123456789', '012345679', '234567', '4567', '67', ''];
  T.forEach((s, t) => { for (let c = 0; c < 10; c++) assert.equal(BC.bankerDraws(t, c), s.includes(c), `Banker ${t}, card ${c}`); assert.equal(BC.bankerDraws(t, null), t < 6, `Banker ${t}, the Player stands`); });
  const deal = s => { const q = s.split(' ').map(Number), h = BC.play(() => ({ r: q.shift() || 10, s: 0 })); return [h.win, h.pt, h.bt, h.p.length, h.b.length, q.length]; };
  assert.deepEqual(deal('9 5 0 3 7 7'), ['P', 9, 8, 2, 2, 2]); // two naturals, nobody draws
  assert.deepEqual(deal('2 3 3 0 8 9'), ['T', 3, 3, 3, 2, 1]); // Banker 3 stands on an 8
  assert.deepEqual(deal('6 5 0 0 9'), ['P', 6, 4, 2, 3, 0]); // the Player stands, the Banker draws with 5
  assert.deepEqual(deal('1 6 1 0 6 1'), ['P', 8, 7, 3, 3, 0]); // Banker 6 draws on a 6
});
test('each bet pays correctly at each table', () => {
  const H = (win, pt, bt, p, b) => ({ win, pt, bt, p: p.map(r => ({ r })), b: b.map(r => ({ r })) }), S = (id, k, h) => { const x = BC.settle(BC.table(id), k, 100, h); return [x.net, x.fee]; };
  const b7 = H('B', 2, 7, [10, 2, 10], [5, 1, 1]), b6 = H('B', 3, 6, [3, 10, 10], [6, 13]), p8 = H('P', 8, 1, [3, 3, 2], [1, 10]), tie = H('T', 6, 6, [6, 10], [12, 6]);
  assert.deepEqual(S('comm', 'B', b7), [100, 5]); assert.deepEqual(S('ez', 'B', b7), [0, 0]); assert.deepEqual(S('ez', 'B', b6), [100, 0]); assert.deepEqual(S('half', 'B', b6), [50, 0]); assert.deepEqual(S('half', 'B', b7), [100, 0]);
  assert.deepEqual(S('ez', 'D7', b7), [4000, 0]); assert.deepEqual(S('ez', 'P8', p8), [2500, 0]); assert.deepEqual(S('half', 'S6', b6), [1200, 0]); assert.deepEqual(S('comm', 'PP', p8), [1100, 0]); assert.deepEqual(S('comm', 'PP', H('P', 4, 1, [10, 13, 4], [1, 10])), [-100, 0]); assert.deepEqual(S('comm', 'PP', H('B', 0, 9, [13, 13], [9, 10])), [1100, 0]);
  for (const k of ['P', 'B']) assert.deepEqual(S('comm', k, tie), [0, 0]);
  assert.deepEqual(S('comm', 'T', tie), [800, 0]); assert.deepEqual(S('comm', 'P', b6), [-100, 0]); assert.deepEqual(S('comm', 'P', p8), [100, 0]);
});
test('shoes, bets and the score board work over 150,000 hands', () => {
  BJ.seed(41);
  for (const r of BC.TABLES) {
    const shoe = new BC.Shoe(r), net = {}, ks = ['P', 'B', 'T', ...BC.sides(r)]; let hands = 0, shoes = 0;
    while (hands < 37500) {
      const h = shoe.deal(); hands++;
      for (const k of ks) { const x = BC.settle(r, k, 1, h); net[k] = (net[k] || 0) + x.net - x.fee; }
      if (shoe.over) {
        assert.ok(shoe.log.length >= (r.decks === 8 ? 70 : 50) && shoe.log.length <= 90, 'hands in the shoe: ' + shoe.log.length); assert.ok(shoe.cards.length >= 2);
        const m = BC.bigRoad(shoe.log), at = new Set(m.map(x => x.col + '|' + x.row));
        assert.equal(at.size, m.length, 'two marks on one place'); assert.equal(m.map(x => x.w).join(''), shoe.log.replace(/T/g, '')); assert.ok(m.every(x => x.row < 6)); assert.equal(m.reduce((a, x) => a + x.t, 0), shoe.log.split('T').length - 1);
        shoes++; shoe.shuffle(); assert.equal(shoe.cards.length, r.decks * 52 - 1 - shoe.burned);
      }
    }
    const sd = { P: 0.95, B: 0.93, T: 2.64, PP: 3.2, BP: 3.2, P8: 4.8, D7: 6.1, S6: 3 };
    for (const k of ks) near(net[k] / hands, -BC.edge(r, k), 4 * sd[k] / Math.sqrt(hands), `${r.id} ${k}`);
  }
});
test('the risk table agrees with a simulation', () => {
  BJ.seed(12); const o = BC.odds(8), N = 6000; let dead = 0;
  for (let i = 0; i < N; i++) { let m = 20; for (let h = 0; h < 160 && m >= 1; h++) { const x = BJ.random(); m += x < o.B ? 0.95 : x < o.B + o.P ? -1 : 0; } if (m < 1) dead++; }
  near(dead / N, BC.risk(20, [160])[0], 0.018, '20 units, two shoes');
});
test('people bet only what they have, and a saved table comes back', () => {
  BJ.seed(5);
  for (const r of BC.TABLES) {
    const c = new BC.Guests({ busy: 2, min: 15 }), shoe = new BC.Shoe(r); c.fill();
    for (let i = 0; i < 1500; i++) {
      c.turn(); assert.ok(c.list.length <= 6 && new Set(c.list.map(b => b.seat)).size === c.list.length);
      const S = { r, log: shoe.log }; c.bet(S);
      for (const b of c.list) { const put = Object.values(b.bets).reduce((a, x) => a + x, 0); assert.ok(put <= b.bank && Object.values(b.bets).every(x => x > 0 && x % 5 === 0), JSON.stringify(b)); }
      c.settle(S, shoe.deal()); assert.ok(c.list.every(b => b.bank >= 0)); if (shoe.over) shoe.shuffle();
    }
    const all = c.all(); assert.ok(all.length > 15 && new Set(all.map(b => b.style)).size >= 6, 'people come and go');
    for (const b of c.list) near(b.bank - b.buy, b.total, 1e-6, 'chips');
    const f = { min: 15, busy: 2, target: 80, about: 80, hands: 9, bank: 400, buy: 450, dec: 9, ok: 9, cost: 0, sec: 10, hist: [450, 400], miss: [], rules: r.id, shoe: BJ.packShoe(shoe.cards), log: shoe.log, last: shoe.last, owed: 1.25, bets: { B: 15 }, people: c.save() };
    const back = BJ.saves.baccarat.clean(JSON.parse(JSON.stringify({ rules: r.id, prefs: {}, play: {}, free: f }))).free;
    assert.equal(back.shoe, f.shoe); assert.equal(back.owed, 1.25); assert.equal(back.people.list.length, c.list.length); assert.deepEqual(back.bets, { B: 15 });
  }
  for (const f of [{}, 3, 'x', { shoe: '<b>' }, { shoe: 'A'.repeat(300), log: 'PBX' }]) assert.equal(BJ.saves.baccarat.clean({ free: f }).free, null);
});
