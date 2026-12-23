// Checks the simulated players: styles differ as intended, and people come and go.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../docs/js/strategy-data.js';
import '../docs/js/core.js';
import '../docs/js/players.js';
import '../docs/js/games.js';
const { BJ } = globalThis;

const round = (G, crowd) => {
  crowd.bet(); G.deal(15); if (G.phase === 'insurance') G.afterInsurance(false);
  while (G.phase === 'play') G.act(BJ.basic(G.r, G.hand.cards, G.up, G.legal()).act);
};
test('each style loses at a different rate, and the book player loses least', () => {
  BJ.seed(5);
  const G = new BJ.Game(BJ.table('strip6')), c = new BJ.Crowd(G, { seats: 6, mine: 6, min: 15 });
  for (const s of ['book', 'safe', 'hunch', 'mimic', 'new', 'bold']) { const b = c.join(s); b.bank = 1e12; b.stay = 1e9; b.unit = 100; b.put = 0; }
  c.seat();
  const N = 150000;
  for (let i = 0; i < N; i++) { round(G, c); for (const b of c.bots) b.put += b.last; }
  const edge = Object.fromEntries(c.bots.map(b => [b.style, b.total / b.put * 100]));
  console.log('result for each $100 bet:', Object.entries(edge).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(', '));
  for (const k of ['safe', 'hunch', 'mimic', 'new']) assert.ok(edge[k] < edge.book - 0.5, k);
  assert.ok(edge.mimic < -4.5);
});
test('people join and leave during a session, and seats never overlap', () => {
  BJ.seed(9);
  const joins = [], sizes = [];
  for (let s = 0; s < 200; s++) {
    const G = new BJ.Game(BJ.table('dd')), c = new BJ.Crowd(G, { min: 15, busy: 1 + s % 2 }); c.fill();
    let j = 0;
    for (let i = 0; i < 160; i++) {
      j += c.turn().length; round(G, c); sizes.push(c.bots.length);
      assert.equal(new Set(c.bots.map(b => b.seat)).size, c.bots.length);
      assert.ok(c.bots.every(b => b.seat !== c.mine && b.bank >= -1e-9 - b.last * 8));
    }
    joins.push(j);
  }
  const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
  console.log('arrivals and departures in 160 hands:', avg(joins).toFixed(1), 'average other players:', avg(sizes).toFixed(1));
  assert.ok(avg(joins) > 8 && Math.min(...joins) > 2);
});
test('a saved session opens with the same shoe and players', () => {
  const G = new BJ.Game(BJ.table('strip6')), c = new BJ.Crowd(G, { min: 15 }); c.fill();
  const f = BJ.cleanFree(JSON.parse(JSON.stringify({ rules: G.r, shoe: BJ.packShoe(G.shoe), rc: 3, bots: c.bots.map(b => b.save()), gone: [] })));
  assert.deepEqual(BJ.openShoe(f.shoe), G.shoe); assert.deepEqual(f.bots, c.bots.map(b => b.save()));
  assert.equal(BJ.cleanFree({ shoe: '<img>' }), null);
});
