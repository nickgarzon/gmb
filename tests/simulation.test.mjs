// Plays basic strategy through the real round engine and compares the result with the calculated house edge.
// The four games run at the same time in worker threads.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import '../docs/js/strategy-data.js';
import '../docs/js/core.js';
const { BJ } = globalThis;

if (!isMainThread) {
  const { id, seed, N } = workerData;
  BJ.seed(seed);
  const r = { ...BJ.table(id), pen: 0.95 }, G = new BJ.Game(r);
  let net = 0, sq = 0;
  for (let i = 0; i < N; i++) {
    // A shuffle after a fixed number of rounds has no cut card effect, so the result is comparable with the calculation.
    if (i % (r.decks > 2 ? 18 : 5) === 0) G.shuffle();
    G.deal(1); if (G.phase === 'insurance') G.afterInsurance(false);
    while (G.phase === 'play') G.act(BJ.basic(r, G.hand.cards, G.up, G.legal()).act);
    net += G.net; sq += G.net * G.net;
  }
  parentPort.postMessage({ ev: net / N, sd: Math.sqrt(sq / N) });
} else {
  const N = +process.env.HANDS || 3e6;
  const run = (id, seed) => new Promise((ok, no) => new Worker(new URL(import.meta.url), { workerData: { id, seed, N } }).on('message', ok).on('error', no));
  test('simulated basic strategy agrees with the calculated edge', async () => {
    const ids = ['strip6', 'high6', 'dd', 'euro'];
    const out = await Promise.all(ids.map((id, i) => run(id, 11 + i)));
    out.forEach(({ ev, sd }, i) => {
      const se = sd / Math.sqrt(N), want = -BJ.edge(BJ.table(ids[i]));
      console.log(ids[i].padEnd(8), 'sim', (ev * 100).toFixed(3), 'calc', (want * 100).toFixed(3), 'se', (se * 100).toFixed(3), 'sd', sd.toFixed(3));
      assert.ok(Math.abs(ev - want) < 4 * se + 0.0005, ids[i]);
    });
  });
}
