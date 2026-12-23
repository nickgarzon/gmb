// Calculates basic strategy and expected values for each rule set from exact deck composition.
// Output: docs/js/strategy-data.js. Run: node tools/gen-strategy.mjs
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';

// Rank index: 0 = ace, 1..8 = 2..9, 9 = ten value.
const val = i => i + 1;
const freshShoe = d => [4, 4, 4, 4, 4, 4, 4, 4, 4, 16].map(n => n * d);
const add = (t, soft, i) => {
  // t = best total, soft = an ace counts as 11
  let nt = t + val(i), ns = soft;
  if (i === 0 && nt + 10 <= 21 && !soft) { nt += 10; ns = true; }
  if (nt > 21 && ns) { nt -= 10; ns = false; }
  return [nt, ns];
};

export function makeCalc({ h17, peek }) {
  let memoStand, memoBest, up;
  // Dealer final distribution. out: [17,18,19,20,21,bust,blackjack]
  function dealer(shoe, n, t, soft, cards, p, out) {
    if (t > 21) { out[5] += p; return; }
    if (cards === 2 && t === 21) { out[6] += p; return; }
    if (t > 17 || (t === 17 && !(soft && h17))) { out[t - 17] += p; return; }
    let m = n, skip = -1;
    if (cards === 1 && peek) { skip = up === 0 ? 9 : up === 9 ? 0 : -1; if (skip >= 0) m -= shoe[skip]; }
    for (let i = 0; i < 10; i++) {
      const c = shoe[i]; if (!c || i === skip) continue;
      const [nt, ns] = add(t, soft, i);
      shoe[i]--; dealer(shoe, n - 1, nt, ns, cards + 1, p * c / m, out); shoe[i]++;
    }
  }
  const total = s => s.reduce((a, b) => a + b, 0);
  function dist(shoe) {
    const k = shoe.join();
    let d = memoStand.get(k);
    if (!d) {
      d = new Float64Array(7);
      const [t, s] = add(0, false, up);
      dealer(shoe, total(shoe), t, s, 1, 1, d);
      memoStand.set(k, d);
    }
    return d;
  }
  function stand(shoe, t) {
    const d = dist(shoe); let ev = d[5] - d[6];
    for (let i = 0; i < 5; i++) ev += t > 17 + i ? d[i] : t < 17 + i ? -d[i] : 0;
    return ev;
  }
  // Probability that the player draws rank i, given what the peek told us about the hole card.
  function draw(shoe, n, i) {
    const c = shoe[i]; if (!c) return 0;
    const skip = peek ? (up === 0 ? 9 : up === 9 ? 0 : -1) : -1;
    if (skip < 0) return c / n;
    const x = shoe[skip], m = n - x;
    return i === skip ? c / (n - 1) : (c / (n - 1)) * ((m - 1) / m);
  }
  function hit(shoe, t, soft) {
    const n = total(shoe); let ev = 0;
    for (let i = 0; i < 10; i++) {
      const p = draw(shoe, n, i); if (!p) continue;
      const [nt, ns] = add(t, soft, i);
      if (nt > 21) { ev -= p; continue; }
      shoe[i]--; ev += p * best(shoe, nt, ns); shoe[i]++;
    }
    return ev;
  }
  function best(shoe, t, soft) {
    if (t === 21) return stand(shoe, 21);
    const k = shoe.join() + '|' + t + soft;
    let v = memoBest.get(k);
    if (v === undefined) {
      v = stand(shoe, t);
      if (!(t >= 19 && !soft)) v = Math.max(v, hit(shoe, t, soft));
      memoBest.set(k, v);
    }
    return v;
  }
  function dbl(shoe, t, soft) {
    // Without a peek a dealer blackjack takes both bets, so stand() at 2x is right.
    const n = total(shoe); let ev = 0;
    for (let i = 0; i < 10; i++) {
      const p = draw(shoe, n, i); if (!p) continue;
      const [nt] = add(t, soft, i);
      shoe[i]--; ev += p * (nt > 21 ? -2 : 2 * stand(shoe, nt)); shoe[i]++;
    }
    return ev;
  }
  // Expected value of a split. x = value of one of the two hands. Resplit allowed once per hand (about 4 hands maximum).
  function split(shoe, i, das, rsa) {
    const n = total(shoe), [t0, s0] = add(0, false, i);
    let A = 0, pp = 0, vp = 0;
    for (let c = 0; c < 10; c++) {
      const p = draw(shoe, n, c); if (!p) continue;
      const [nt, ns] = add(t0, s0, c);
      shoe[c]--;
      let v;
      if (i === 0) v = stand(shoe, nt);
      else { v = best(shoe, nt, ns); if (das) v = Math.max(v, dbl(shoe, nt, ns)); }
      shoe[c]++;
      if (c === i && (i !== 0 || rsa)) { pp = p; vp = v; } else A += p * v;
    }
    const x0 = A + pp * vp;
    return 2 * (A + pp * Math.max(vp, 2 * x0));
  }
  return {
    setUp(u) { up = u; memoStand = new Map(); memoBest = new Map(); },
    stand, hit, dbl, split, dist, total, best,
  };
}

const r4 = x => Math.round(x * 1e4) / 1e4;

export function tables({ decks, h17, peek, shoe0 }) {
  const calc = makeCalc({ h17, peek });
  const out = { hard: {}, soft: {}, pair: {} };
  const full = shoe0 || freshShoe(decks);
  for (let u = 0; u < 10; u++) {
    calc.setUp(u);
    const base = full.slice(); base[u]--;
    const acc = {};
    for (let a = 0; a < 10; a++) for (let b = a; b < 10; b++) {
      const shoe = base.slice();
      const w = a === b ? shoe[a] * (shoe[a] - 1) / 2 : shoe[a] * shoe[b];
      shoe[a]--; shoe[b]--;
      if (shoe[a] < 0 || shoe[b] < 0) continue;
      let [t, s] = add(0, false, a); [t, s] = add(t, s, b);
      const ev = [calc.stand(shoe, t), t === 21 ? -9 : calc.hit(shoe, t, s), t === 21 ? -9 : calc.dbl(shoe, t, s)];
      if (a === b) {
        ev.push(calc.split(shoe, a, false), calc.split(shoe, a, true));
        if (a === 0) ev.push(calc.split(shoe, a, true, true));
        (out.pair[val(a)] ||= [])[u] = ev.map(r4);
      } else {
        const k = (s ? 's' : 'h') + t, q = acc[k] ||= [0, 0, 0, 0];
        q[0] += w; for (let j = 0; j < 3; j++) q[j + 1] += w * ev[j];
      }
    }
    for (const k in acc) {
      const [w, ...e] = acc[k];
      (out[k[0] === 's' ? 'soft' : 'hard'][k.slice(1)] ||= [])[u] = e.map(x => r4(x / w));
    }
  }
  return out;
}

if (!isMainThread && workerData?.gen) parentPort.on('message', j => parentPort.postMessage([j.key, tables(j)]));

if (isMainThread && process.argv[1] === fileURLToPath(import.meta.url)) {
  const jobs = [], data = {};
  for (const peek of [true, false]) for (const decks of peek ? [1, 2, 6, 8] : [2, 6, 8]) for (const h17 of [true, false]) {
    const key = `${decks}${h17 ? 'H' : 'S'}${peek ? 'P' : 'N'}`;
    jobs.push({ key, decks, h17, peek }); data[key] = null;
  }
  await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, () => new Promise((ok, no) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { gen: true } });
    const next = () => jobs.length ? w.postMessage(jobs.shift()) : (w.terminate(), ok());
    w.on('message', ([k, t]) => { data[k] = t; next(); }).on('error', no); next();
  })));
  const js = '// Generated by tools/gen-strategy.mjs. Do not edit by hand.\n' +
    '// Expected value of each play per unit bet. Upcard order: A,2,3,4,5,6,7,8,9,10.\n' +
    '// hard/soft rows: [stand, hit, double]. pair rows: [stand, hit, double, split without DAS, split with DAS]. Aces add: split with resplit.\n' +
    '(function (g) { g.BJ_EV = ' + JSON.stringify(data) + '; })(typeof window !== "undefined" ? window : globalThis);\n';
  writeFileSync(new URL('../docs/js/strategy-data.js', import.meta.url), js);
  console.log('bytes', js.length);
}
