// Does a streak change the next hand? Deals full 8 deck shoes and counts how often Banker wins after a streak, without ties.
// Run: node tools/sim-baccarat.mjs [million hands per worker]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { cpus } from 'node:os';
import '../docs/js/strategy-data.js';
import '../docs/js/core.js';
import '../docs/js/players.js';
import '../docs/js/games.js';
import '../docs/js/bac.js';
const { BJ } = globalThis, BC = BJ.bac, MAX = 8;
if (isMainThread) {
  const n = +(process.argv[2] || 10), k = Math.min(4, cpus().length), sum = {};
  await Promise.all(Array.from({ length: k }, (_, i) => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { seed: 71 + i, hands: n * 1e6 } }); w.on('message', m => { for (const x in m) { sum[x] = sum[x] || [0, 0]; sum[x][0] += m[x][0]; sum[x][1] += m[x][1]; } }); w.on('exit', ok); w.on('error', no); })));
  console.log(`${n * k} million hands`);
  for (const w of ['B', 'P']) for (let i = 1; i <= MAX; i++) { const [a, b] = sum[w + i], p = b / a; console.log(`after ${i}${i === MAX ? ' or more' : ''} ${w === 'B' ? 'Banker' : 'Player'} wins: Banker wins ${(p * 100).toFixed(2)}% (+/- ${(200 * Math.sqrt(p * (1 - p) / a)).toFixed(2)}) of ${a} hands`); }
  const all = Object.values(sum).reduce((a, x) => [a[0] + x[0], a[1] + x[1]], [0, 0]); console.log(`after any hand: ${(all[1] / all[0] * 100).toFixed(2)}%`);
} else {
  BJ.seed(workerData.seed); const S = new BC.Shoe(BC.TABLES[0]), out = {}; let left = workerData.hands;
  for (const w of ['B', 'P']) for (let i = 1; i <= MAX; i++) out[w + i] = [0, 0];
  while (left > 0) { S.shuffle(); let w = '', n = 0; while (!S.over) { const h = S.deal(); left--; if (h.win === 'T') continue; if (n) { const c = out[w + Math.min(n, MAX)]; c[0]++; if (h.win === 'B') c[1]++; } if (h.win === w) n++; else { w = h.win; n = 1; } } }
  parentPort.postMessage(out);
}
