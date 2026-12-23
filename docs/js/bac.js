// Baccarat: rules, exact odds, the shoe, the score boards and the simulated bettors. No page code here.
(function (g) {
  'use strict';
  const BJ = g.BJ, { rnd, pick } = BJ, V = BJ.valid, chance = p => BJ.random() < p;
  const BC = BJ.bac = {};

  // ---------- Versions of the game ----------
  // kind: comm = 5% commission, ez = a Banker win with a three-card 7 is a push, half = a Banker win with 6 pays half.
  BC.TABLES = [
    { id: 'comm', name: 'Commission baccarat', kind: 'comm', decks: 8, tag: '8 decks, 5% commission', seen: 'The classic game. High limit rooms and many mini tables use it. Start here.' },
    { id: 'ez', name: 'EZ Baccarat', kind: 'ez', decks: 8, tag: '8 decks, no commission, Banker 7 pushes', seen: 'Very common on mini tables. A Banker win with a three-card 7 is a push, and there is no commission.' },
    { id: 'half', name: 'No commission, 6 pays half', kind: 'half', decks: 8, tag: '8 decks, a Banker 6 pays 1 to 2', seen: 'The sign can say Super 6 or commission free. A Banker win with a total of 6 pays only half.' },
    { id: 'comm6', name: 'Commission, six decks', kind: 'comm', decks: 6, tag: '6 decks, 5% commission', seen: 'Less common. The odds are almost the same as with 8 decks.' },
  ];
  BC.table = id => BC.TABLES.find(t => t.id === id) || BC.TABLES[0];

  // ---------- Points and the drawing rules ----------
  const val = BC.val = c => c.r > 9 ? 0 : c.r;
  const total = BC.total = cs => cs.reduce((a, c) => a + val(c), 0) % 10;
  BC.playerDraws = t => t <= 5;
  // p3: value of the Player's third card, or null when the Player stands.
  const LOW = [0, 0, 0, 0, 2, 4, 6], bankerDraws = BC.bankerDraws = (t, p3) => p3 === null ? t <= 5 : t <= 2 ? true : t === 3 ? p3 !== 8 : t <= 6 ? p3 >= LOW[t] && p3 <= 7 : false;

  // One hand. next() gives the next card. The cards come in the order of a real table: Player, Banker, Player, Banker.
  BC.play = next => {
    const p = [next()], b = [next()]; p.push(next()); b.push(next());
    const p2 = total(p), b2 = total(b), nat = p2 > 7 || b2 > 7; let p3 = null;
    if (!nat && BC.playerDraws(p2)) { const c = next(); p.push(c); p3 = val(c); }
    if (!nat && bankerDraws(b2, p3)) b.push(next());
    const pt = total(p), bt = total(b);
    return { p, b, p2, b2, p3, nat, pt, bt, win: pt > bt ? 'P' : bt > pt ? 'B' : 'T' };
  };

  // ---------- Exact odds ----------
  // All outcomes for a shoe of n decks, by card value. The shoe composition changes with each card.
  const cache = {};
  BC.odds = decks => {
    if (cache[decks]) return cache[decks];
    const N = decks * 52, n = [decks * 16]; for (let v = 1; v < 10; v++) n[v] = decks * 4;
    const o = { P: 0, B: 0, T: 0, b6: 0, b7: 0, p8: 0, cards: { 4: 0, 5: 0, 6: 0 }, nat: 0, margin: { P: {}, B: {} } };
    const end = (w, a, b, k, nat) => {
      o.cards[k.p + k.b] += w; if (nat) o.nat += w;
      const m = Math.abs(a - b), add = (s, x) => { o.margin[s][x] = (o.margin[s][x] || 0) + w; };
      if (a > b) { o.P += w; add('P', nat ? 'nat' : m); if (k.p === 3 && a === 8) o.p8 += w; }
      else if (b > a) { o.B += w; add('B', nat ? 'nat' : m); if (b === 6) o.b6 += w; if (k.b === 3 && b === 7) o.b7 += w; }
      else { o.T += w; if (nat) { add('P', 'tie'); add('B', 'tie'); } }
    };
    for (let a = 0; a < 10; a++) { const w1 = n[a] / N; n[a]--;
      for (let b = 0; b < 10; b++) { const w2 = w1 * n[b] / (N - 1); n[b]--;
        for (let c = 0; c < 10; c++) { const w3 = w2 * n[c] / (N - 2); n[c]--;
          for (let d = 0; d < 10; d++) { const w4 = w3 * n[d] / (N - 3); n[d]--;
            const p = (a + c) % 10, q = (b + d) % 10;
            if (p > 7 || q > 7) end(w4, p, q, { p: 2, b: 2 }, true);
            else if (p > 5) { if (q > 5) end(w4, p, q, { p: 2, b: 2 }); else for (let e = 0; e < 10; e++) end(w4 * n[e] / (N - 4), p, (q + e) % 10, { p: 2, b: 3 }); }
            else for (let e = 0; e < 10; e++) { const w5 = w4 * n[e] / (N - 4), x = (p + e) % 10; if (!bankerDraws(q, e)) { end(w5, x, q, { p: 3, b: 2 }); continue; } n[e]--; for (let f = 0; f < 10; f++) end(w5 * n[f] / (N - 5), x, (q + f) % 10, { p: 3, b: 3 }); n[e]++; }
            n[d]++; } n[c]++; } n[b]++; } n[a]++; }
    o.pair = (4 * decks - 1) / (52 * decks - 1);
    return cache[decks] = o;
  };

  // ---------- Bets ----------
  // side: which hand the bet follows. good: true for the two main bets.
  BC.BETS = {
    P: { name: 'Player', pays: '1 to 1', good: true }, B: { name: 'Banker', pays: '1 to 1', good: true }, T: { name: 'Tie', pays: '8 to 1' },
    PP: { name: 'Player pair', pays: '11 to 1' }, BP: { name: 'Banker pair', pays: '11 to 1' },
    P8: { name: 'Panda 8', pays: '25 to 1' }, D7: { name: 'Dragon 7', pays: '40 to 1' }, S6: { name: 'Super 6', pays: '12 to 1' },
  };
  BC.sides = r => r.kind === 'ez' ? ['P8', 'D7'] : r.kind === 'half' ? ['S6'] : ['PP', 'BP'];
  // House edge as a part of the bet. Ties count as bets.
  BC.edge = (r, k) => {
    const o = BC.odds(r.decks);
    return k === 'P' ? o.B - o.P : k === 'B' ? (r.kind === 'comm' ? o.P - 0.95 * o.B : r.kind === 'ez' ? o.P - (o.B - o.b7) : o.P - (o.B - 0.5 * o.b6)) : k === 'T' ? 1 - 9 * o.T : k === 'PP' || k === 'BP' ? 1 - 12 * o.pair : k === 'P8' ? 1 - 26 * o.p8 : k === 'D7' ? 1 - 41 * o.b7 : 1 - 13 * o.b6;
  };
  // Dragon Bonus: a side bet on a win by many points. A natural win pays 1 to 1 and a natural tie is a push.
  BC.bonusEdge = (decks, s) => { const m = BC.odds(decks).margin[s], pay = { 9: 30, 8: 10, 7: 6, 6: 4, 5: 2, 4: 1, nat: 1 }; let win = 0, all = 0; for (const k in m) { if (pay[k]) { win += pay[k] * m[k]; all += m[k]; } else if (k === 'tie') all += m[k]; } return 1 - all - win; };
  BC.sd = (r, k) => { const o = BC.odds(r.decks), e = -BC.edge(r, k), sq = k === 'P' ? o.P + o.B : k === 'B' ? o.P + (r.kind === 'comm' ? 0.95 * 0.95 * o.B : r.kind === 'ez' ? o.B - o.b7 : o.B - 0.75 * o.b6) : k === 'T' ? 64 * o.T + (1 - o.T) : 0; return Math.sqrt(sq - e * e); };
  // Chance to lose a session bank of some units with one unit on Banker each hand, 5% commission. Exact, in steps of 0.05 units.
  // at: the hand numbers to report, from low to high.
  BC.risk = (units, at) => {
    const o = BC.odds(8), S = 20, N = at[at.length - 1], top = (units + N) * S, out = []; let p = new Float64Array(top + 21), dead = 0; p[units * S] = 1;
    for (let i = 1; i <= N; i++) { const t = new Float64Array(top + 21); for (let x = S; x <= Math.min(top, (units + i) * S); x++) { const w = p[x]; if (w < 1e-14) continue; t[x] += w * o.T; t[x + 19] += w * o.B; if (x < 2 * S) dead += w * o.P; else t[x - S] += w * o.P; } p = t; if (at.includes(i)) out.push(dead); }
    return out;
  };
  // Result of one bet: net = chips won or lost, fee = commission that the dealer writes down.
  BC.settle = (r, k, amt, h) => {
    const pair = c => c[0].r === c[1].r, L = { net: -amt, fee: 0 }, W = x => ({ net: amt * x, fee: 0 }), push = { net: 0, fee: 0 };
    if (k === 'P') return h.win === 'P' ? W(1) : h.win === 'T' ? push : L;
    if (k === 'B') { if (h.win === 'T') return push; if (h.win !== 'B') return L; if (r.kind === 'ez' && h.bt === 7 && h.b.length === 3) return push; if (r.kind === 'half' && h.bt === 6) return W(0.5); return { net: amt, fee: r.kind === 'comm' ? amt * 0.05 : 0 }; }
    const hit = { T: h.win === 'T' && 8, PP: pair(h.p) && 11, BP: pair(h.b) && 11, P8: h.win === 'P' && h.pt === 8 && h.p.length === 3 && 25, D7: h.win === 'B' && h.bt === 7 && h.b.length === 3 && 40, S6: h.win === 'B' && h.bt === 6 && 12 }[k];
    return hit ? W(hit) : L;
  };

  // ---------- The shoe ----------
  BC.CUT = 14; // cards behind the cut card
  BC.Shoe = class {
    constructor(r) { this.r = r; this.shuffle(); }
    shuffle() { this.cards = BJ.newShoe(this.r.decks); this.size = this.cards.length; const c = this.cards.pop(); this.burn = c; this.burned = val(c) || 10; for (let i = 0; i < this.burned; i++) this.cards.pop(); this.log = ''; this.last = false; this.over = false; }
    next() { return this.cards.pop(); }
    deal() {
      if (this.last) this.over = true;
      const h = BC.play(() => this.next()); this.log += h.win;
      // The hand after the cut card is the last one of the shoe.
      if (this.cards.length <= BC.CUT) { if (this.last) this.over = true; this.last = true; }
      return h;
    }
  };

  // ---------- Score boards ----------
  // Big road: a new column starts when the winner changes. Ties go on the last mark. Six rows, then the line turns to the right.
  BC.bigRoad = log => {
    const out = [], used = {}; let col = -1, row = 0, start = -1, last = '', lead = 0;
    for (const w of log) {
      if (w === 'T') { if (out.length) out[out.length - 1].t++; else lead++; continue; }
      if (w !== last) { start++; while (used[start + '|0']) start++; col = start; row = 0; last = w; }
      else if (row < 5 && !used[col + '|' + (row + 1)] && !out[out.length - 1].turned) row++;
      else { col++; out[out.length - 1].turned = true; }
      const m = { w, col, row, t: lead, turned: out.length > 0 && w === out[out.length - 1].w && out[out.length - 1].turned }; lead = 0; used[col + '|' + row] = 1; out.push(m);
    }
    return out;
  };
  BC.streak = log => { const s = log.replace(/T/g, ''); let n = 0; while (n < s.length && s[s.length - 1 - n] === s[s.length - 1]) n++; return { w: s[s.length - 1] || '', n }; };

  // ---------- Simulated bettors ----------
  const lastWin = S => BC.streak(S.log).w || pick(['P', 'B']), other = w => w === 'P' ? 'B' : 'P';
  const side = (b, S) => { const l = BC.sides(S.r); return { [pick(l)]: Math.max(5, Math.round(b.unit / 3 / 5) * 5) }; };
  BC.STYLES = {
    bank: { name: 'Banker only', w: 4, stay: 55, text: 'Bets on Banker each time', note: 'Made the bet with the lowest house edge on each hand.', bets: b => ({ B: b.unit }) },
    ride: { name: 'Rides the streak', w: 5, stay: 40, text: 'Bets on the last winner', note: 'Copied the last winner. The cards have no memory, so the average result is the same as with any other pattern.', bets: (b, S) => ({ [lastWin(S)]: b.unit }) },
    chop: { name: 'Bets on a change', w: 3, stay: 35, text: 'Bets against the last winner', note: 'Waited for a change after each result. It costs the same as any other pattern.', bets: (b, S) => ({ [other(lastWin(S))]: b.unit }) },
    play: { name: 'Player only', w: 2, stay: 40, text: 'Bets on Player each time', note: 'Paid no commission, but the house edge is a little higher than on Banker.', bets: b => ({ P: b.unit }) },
    tie: { name: 'Tie hunter', w: 2, stay: 25, text: 'Adds a tie bet to each hand', note: 'Lost about 14% of each tie bet on average.', bets: (b, S) => ({ [lastWin(S)]: b.unit, T: Math.max(5, Math.round(b.unit / 3 / 5) * 5) }) },
    side: { name: 'Side bet fan', w: 3, stay: 25, text: 'Likes the big payouts', note: 'Added side bets with a large house edge.', bets: (b, S) => Object.assign({ [pick(['P', 'B'])]: b.unit }, side(b, S)) },
    dbl: { name: 'Doubles after a loss', w: 2, stay: 18, text: 'Doubles the bet after a loss', note: 'Many small wins, then one very large loss. The average is still negative.', bets: b => ({ B: b.net < 0 ? Math.min((b.last || b.unit) * 2, b.unit * 32) : b.net === 0 ? b.last || b.unit : b.unit }) },
    big: { name: 'Big bettor', w: 1, stay: 12, units: [5, 8, 10], buys: [8, 12, 20], text: 'A few large bets, then a walk', note: 'Large bets for a short time. The swings are large too.', bets: (b, S) => ({ [chance(0.6) ? 'B' : 'P']: b.unit * pick([1, 1, 2]) }) },
  };
  BC.Guests = class extends BJ.Guests {
    constructor(o) { super(Object.assign({ styles: BC.STYLES, spots: 6, goal: [0, 2, 5], buys: [15, 20, 30], keep: ['last', 'put', 'exp'], make: b => ({ last: 0, put: 0, exp: 0 }) }, o)); }
    // Everybody bets before the cards come out. A bet is never larger than the chips of the person.
    bet(S) {
      for (const b of this.list) {
        const want = this.kind(b).bets(b, S); b.bets = {}; let left = b.bank;
        for (const k in want) { const a = Math.min(Math.round(want[k] / 5) * 5, Math.floor(left / 5) * 5); if (a >= 5) { b.bets[k] = a; left -= a; } }
        b.last = b.bets.B || b.bets.P || 0;
      }
    }
    settle(S, h) { for (const b of this.list) { let net = 0; for (const k in b.bets) { const x = BC.settle(S.r, k, b.bets[k], h); net += x.net - x.fee; b.put += b.bets[k]; b.exp += b.bets[k] * BC.edge(S.r, k); } b.net = net; b.bank += net; b.total += net; b.rounds++; } }
  };

  // ---------- Saved data ----------
  const SPEC = { hands: [160, 80, 25, 0], seats: [1, 2, 0], min: [15, 10, 25, 50, 100], call: [true, false], road: [true, false] };
  const money = x => Math.max(0, V.num(x, 0));
  BJ.saves.baccarat = {
    fresh: () => ({ rules: 'comm', prefs: V.prefs({}, SPEC), play: V.play(), free: null }),
    clean(o) {
      const f = o.free; let free = null;
      if (f && typeof f === 'object' && typeof f.shoe === 'string' && /^[A-Za-z]{0,416}$/.test(f.shoe) && f.shoe.length > BC.CUT - 7 && /^[PBT]{0,100}$/.test(f.log)) {
        const bets = {}; for (const k in BC.BETS) if (f.bets && f.bets[k] > 0) bets[k] = V.num(f.bets[k], 0);
        free = Object.assign(V.live(f), { rules: BC.table(f.rules).id, shoe: f.shoe, log: f.log, last: !!f.last, owed: money(f.owed), bets, call: f.call !== false, side: money(f.side), hint: V.list(f.hint).filter(k => BC.BETS[k]), people: V.guests(f.people, BC.STYLES, 6, b => ({ last: money(b.last), put: money(b.put), exp: money(b.exp) })) });
      }
      return { rules: BC.table(o.rules).id, prefs: V.prefs(o.prefs, SPEC), play: V.play(o.play), free };
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
