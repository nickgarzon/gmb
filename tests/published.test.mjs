// The charts and house edges published at wizardofodds.com, typed in by hand, against the app's own numbers.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../docs/js/strategy-data.js';
import '../docs/js/core.js';
const { BJ } = globalThis;

// One letter group for each upcard, 2 to 10 then ace. Ph, Pd and Ps: split if double after split is allowed, else hit, double or stand.
const S5 = 'S S S S S', H4 = 'H H H H', all = x => Array(10).fill(x).join(' ');
const common = {
  h14: `${S5} H ${H4}`, h13: `${S5} H ${H4}`, h12: `H H S S S H ${H4}`, h10: 'Dh Dh Dh Dh Dh Dh Dh Dh H H', s20: all('S'),
  p1: all('P'), p10: all('S'), p9: 'P P P P P S P P S S', p5: 'Dh Dh Dh Dh Dh Dh Dh Dh H H',
};
const shoe = {
  h9: 'H Dh Dh Dh Dh H H H H H', h8: all('H'), s17: 'H Dh Dh Dh Dh H H H H H', s16: 'H H Dh Dh Dh H H H H H', s15: 'H H Dh Dh Dh H H H H H', s14: 'H H H Dh Dh H H H H H', s13: 'H H H Dh Dh H H H H H',
  p7: `P P P P P P ${H4}`, p6: `Ph P P P P H ${H4}`, p4: `H H H Ph Ph H ${H4}`, p3: `Ph Ph P P P P ${H4}`, p2: `Ph Ph P P P P ${H4}`,
};
const two = { ...shoe, h9: `Dh Dh Dh Dh Dh H ${H4}`, h11: all('Dh'), p7: 'P P P P P P Ph H H H', p6: `P P P P P Ph ${H4}` };
const soft1 = 'H H Dh Dh Dh H H H H H';
const one = {
  h11: all('Dh'), h9: `Dh Dh Dh Dh Dh H ${H4}`, h8: `H H H Dh Dh H ${H4}`, s19: 'S S S S Ds S S S S S', s17: `Dh Dh Dh Dh Dh H ${H4}`, s16: soft1, s15: soft1, s14: soft1, s13: soft1,
  p8: all('P'), p6: `P P P P P Ph ${H4}`, p4: `H H Ph Pd Pd H ${H4}`, p3: 'Ph Ph P P P P Ph H H H', p2: `Ph P P P P P ${H4}`,
};
const h17soft = { s19: 'S S S S Ds S S S S S', s18: 'Ds Ds Ds Ds Ds S S H H H' };
const s17soft = { s19: all('S'), s18: 'S Ds Ds Ds Ds S S H H H' };
const CHARTS = {
  '6 H17': { ...common, ...shoe, ...h17soft, h17: 'S S S S S S S S S Rs', h16: `${S5} H H Rh Rh Rh`, h15: `${S5} H H H Rh Rh`, h11: all('Dh'), p8: 'P P P P P P P P P Rp' },
  '6 S17': { ...common, ...shoe, ...s17soft, h17: all('S'), h16: `${S5} H H Rh Rh Rh`, h15: `${S5} H H H Rh H`, h11: 'Dh Dh Dh Dh Dh Dh Dh Dh Dh H', p8: all('P') },
  '2 H17': { ...common, ...two, ...h17soft, s14: soft1, h17: 'S S S S S S S S S Rs', h16: `${S5} H H H Rh Rh`, h15: `${S5} H H H Rh Rh`, p8: 'P P P P P P P P P Rx' },
  '2 S17': { ...common, ...two, ...s17soft, h17: all('S'), h16: `${S5} H H H Rh Rh`, h15: `${S5} H H H Rh H`, p8: all('P') },
  '1 H17': { ...common, ...one, h17: 'S S S S S S S S S Rs', h16: `${S5} H H H Rh Rh`, h15: `${S5} H H H H Rh`, s18: 'S Ds Ds Ds Ds S S H H H', p9: 'P P P P P S P P S Ps', p7: 'P P P P P P Ph H Rs Rh' },
  '1 S17': { ...common, ...one, h17: all('S'), h16: `${S5} H H H Rh Rh`, h15: `${S5} H H H H H`, s18: 'S Ds Ds Ds Ds S S H H S', p7: 'P P P P P P Ph H Rs H' },
};
const want = (c, das, ls) => {
  if (c === 'Rx') return das ? 'P' : ls ? 'Rp' : 'P'; // Two decks: surrender 8,8 v ace only without double after split.
  if (c[0] === 'R') return ls ? c : c[1].toUpperCase();
  if (c[0] === 'P' && c[1]) return das ? 'P' : { h: 'H', d: 'Dh', s: 'S' }[c[1]];
  return c;
};
test('all six published charts, with and without DAS and surrender', () => {
  const bad = []; let cells = 0;
  for (const [key, chart] of Object.entries(CHARTS)) for (const decks of key[0] === '6' ? [6, 8] : [+key[0]])
    for (const das of [true, false]) for (const ls of [true, false]) {
      const r = { decks, h17: key.endsWith('H17'), das, ls, pay: 1.5, peek: true, rsa: false };
      for (const row in chart) chart[row].split(' ').forEach((c, i) => {
        cells++;
        const w = want(c, das, ls), got = BJ.code(r, row, BJ.UPS[i]);
        if (w !== got) bad.push(`${key} decks=${decks} das=${das} ls=${ls} ${row} v ${BJ.UPS[i]}: published ${w}, app ${got} ${JSON.stringify(BJ.evs(r, row, BJ.UPS[i]))}`);
      });
    }
  console.log('  ', cells, 'cells compared');
  assert.deepEqual(bad, []);
});
// "Optimal results" from the site's house edge calculator, in percent.
const EDGE = { strip6: 0.616, strip6ls: 0.460, high6: 0.262, dd: 0.380, ddnodas: 0.525, strip65: 1.975, sd65: 1.547, eight: 0.553, eights17: 0.355, euro: 0.514 };
test('house edges agree with the published calculator', () => {
  for (const t of BJ.TABLES) assert.ok(Math.abs(BJ.edge(t) * 100 - EDGE[t.id]) < 0.02, t.id);
});
