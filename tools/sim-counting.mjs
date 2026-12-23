// Measures what Hi-Lo counting is worth with the bet ramps and index plays that the trainer teaches.
// Run: node tools/sim-counting.mjs strip6 40000000      (table id, rounds)
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import '../docs/js/strategy-data.js';
import '../docs/js/core.js';
const { BJ } = globalThis;
if (!isMainThread) {
  const { id, N, seed } = workerData, r = BJ.table(id);
  BJ.seed(seed);
  const G = new BJ.Game(r), by = {}; let net = 0, sq = 0, bets = 0;
  for (let i = 0; i < N; i++) {
    if (G.mustShuffle) G.shuffle();
    const tc = G.tc, bet = BJ.units(r, tc);
    G.deal(bet); if (G.phase === 'insurance') G.afterInsurance(G.tc >= 3);
    while (G.phase === 'play') G.act(BJ.withCount(r, G.hand.cards, G.up, G.legal(), G.tc).act);
    const b = by[Math.max(-5, Math.min(7, tc))] ||= [0, 0, 0]; b[0]++; b[1] += G.net / bet; b[2] += (G.net / bet) ** 2;
    net += G.net; sq += G.net ** 2; bets += bet;
  }
  parentPort.postMessage({ net, sq, bets, by });
} else {
  const id = process.argv[2] || 'strip6', N = +process.argv[3] || 4e6, W = 2;
  const out = await Promise.all(Array.from({ length: W }, (_, i) => new Promise((ok, no) => new Worker(new URL(import.meta.url), { workerData: { id, N: N / W, seed: 100 + i } }).on('message', ok).on('error', no))));
  const s = k => out.reduce((a, o) => a + o[k], 0), sd = Math.sqrt(s('sq') / N);
  console.log(id, 'units per 100 rounds', (s('net') / N * 100).toFixed(2), '+-', (sd / Math.sqrt(N) * 100).toFixed(2), 'sd per round', sd.toFixed(2), 'average bet', (s('bets') / N).toFixed(2), 'edge on money bet', (s('net') / s('bets') * 100).toFixed(2) + '%');
  for (let t = -5; t <= 7; t++) { const b = out.reduce((a, o) => (o.by[t] || [0, 0, 0]).map((x, i) => x + a[i]), [0, 0, 0]); if (b[0]) console.log('  TC', String(t).padStart(2), 'share', (b[0] / N * 100).toFixed(1).padStart(5) + '%', 'edge', (b[1] / b[0] * 100).toFixed(2).padStart(6) + '%', '+-', (Math.sqrt(b[2] / b[0] / b[0]) * 100).toFixed(2)); }
}
