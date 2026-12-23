// Calculates Hi-Lo true count indices from deck composition, as an independent check of the published numbers.
// Run: node tools/check-indices.mjs H   (dealer hits soft 17)   or   S   (dealer stands on soft 17)
import { makeCalc } from './gen-strategy.mjs';
const h17 = process.argv[2] !== 'S', calc = makeCalc({ h17, peek: true });
// Three decks remain. Low cards 2-6 leave and high cards 10-A stay as the count rises.
const shoeAt = tc => { const x = 1.5 * tc, lo = (60 - x) / 5, hi = (60 + x) / 5; return [hi, lo, lo, lo, lo, lo, 12, 12, 12, hi * 4]; };
const two = { 16: [[10, 6], [9, 7]], 15: [[10, 5], [9, 6], [8, 7]], 14: [[10, 4], [9, 5], [8, 6]], 13: [[10, 3], [9, 4], [8, 5], [7, 6]],
  12: [[10, 2], [9, 3], [8, 4], [7, 5]], 11: [[9, 2], [8, 3], [7, 4], [6, 5]], 10: [[8, 2], [7, 3], [6, 4]], 9: [[7, 2], [6, 3], [5, 4]], 20: [[10, 10]] };
const jobs = [['16v10', 'S'], ['15v10', 'S'], ['20v5', 'P'], ['20v6', 'P'], ['10v10', 'D'], ['12v3', 'S'], ['12v2', 'S'], ['11v1', 'D'], ['9v2', 'D'], ['10v1', 'D'],
  ['9v7', 'D'], ['16v9', 'S'], ['13v2', 'S'], ['12v4', 'S'], ['12v5', 'S'], ['12v6', 'S'], ['13v3', 'S'], ['14v10', 'R'], ['15v10', 'R'], ['15v9', 'R'], ['15v1', 'R']];
const gain = (t, u, act, tc) => {
  const base = shoeAt(tc); base[u - 1]--; calc.setUp(u - 1);
  let g = 0, w = 0;
  for (const [a, b] of two[t]) {
    const s = base.slice(), p = s[a - 1] * s[b - 1]; s[a - 1]--; s[b - 1]--;
    const S = calc.stand(s, t), H = t === 20 ? -1 : calc.hit(s, t, false);
    const v = act === 'S' ? S - H : act === 'D' ? calc.dbl(s, t, false) - H : act === 'P' ? calc.split(s, 9, true) - S : -0.5 - Math.max(S, H);
    g += p * v; w += p;
  }
  return g / w;
};
for (const [k, act] of jobs) {
  const [t, u] = k.split('v').map(Number);
  let lo = -8, hi = 10;
  for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2; gain(t, u, act, m) > 0 ? hi = m : lo = m; }
  console.log(h17 ? 'H17' : 'S17', k.replace('v1', k.endsWith('v1') ? 'vA' : 'v1'), act, 'index', ((lo + hi) / 2).toFixed(1));
}
