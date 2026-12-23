// Game rules, strategy lookups, card counting and the round engine. No page code here, so tests can load it in Node.
(function (g) {
  'use strict';
  const BJ = g.BJ = g.BJ || {};

  // ---------- Random numbers ----------
  let seeded = null;
  BJ.seed = n => { let a = n >>> 0; seeded = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const buf = new Uint32Array(1);
  BJ.random = () => seeded ? seeded() : (g.crypto.getRandomValues(buf), buf[0] / 4294967296);
  const rnd = BJ.rnd = n => Math.floor(BJ.random() * n);
  BJ.pick = a => a[rnd(a.length)];
  BJ.shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  BJ.weighted = (items, w) => { const ws = items.map(w), s = ws.reduce((a, b) => a + b, 0); let r = BJ.random() * s; for (let i = 0; i < items.length; i++) if ((r -= ws[i]) <= 0) return items[i]; return items[items.length - 1]; };

  // ---------- Cards and hands ----------
  // A card is {r: 1..13, s: 0..3}. Suits: 0 spades, 1 hearts, 2 diamonds, 3 clubs.
  const RN = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  BJ.rank = c => RN[c.r];
  const cv = BJ.value = c => Math.min(c.r, 10);
  BJ.card = (v, s) => ({ r: v === 10 ? 10 + rnd(4) : v, s: s === undefined ? rnd(4) : s });
  BJ.hand = cards => {
    let t = 0, ace = false;
    for (const c of cards) { t += cv(c); if (c.r === 1) ace = true; }
    const soft = ace && t + 10 <= 21;
    return { t: soft ? t + 10 : t, soft };
  };
  BJ.isBJ = cards => cards.length === 2 && BJ.hand(cards).t === 21;
  BJ.upName = v => v === 1 ? 'ace' : String(v);
  BJ.upShort = v => v === 1 ? 'A' : String(v);
  BJ.UPS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 1];
  BJ.tag = c => { const v = cv(c); return v >= 2 && v <= 6 ? 1 : v >= 7 && v <= 9 ? 0 : -1; };

  // ---------- Tables (rule sets), most useful Las Vegas games first ----------
  BJ.TABLES = [
    { id: 'strip6', name: 'Strip six deck', decks: 6, h17: true, das: true, ls: false, pay: 1.5, peek: true, rsa: false, pen: 0.75, seen: 'The standard 3 to 2 shoe game on the Strip. Start here.' },
    { id: 'strip6ls', name: 'Six deck with surrender', decks: 6, h17: true, das: true, ls: true, pay: 1.5, peek: true, rsa: true, pen: 0.75, seen: 'The same shoe with late surrender and resplit aces. Many large resorts offer it.' },
    { id: 'high6', name: 'High limit six deck', decks: 6, h17: false, das: true, ls: true, pay: 1.5, peek: true, rsa: true, pen: 0.75, seen: 'High limit rooms. The dealer stands on soft 17, so the house edge is low.' },
    { id: 'dd', name: 'Double deck', decks: 2, h17: true, das: true, ls: false, pay: 1.5, peek: true, rsa: false, pen: 0.6, seen: 'Pitch game, dealt by hand. Common in Las Vegas at medium limits.' },
    { id: 'ddnodas', name: 'Double deck, no DAS', decks: 2, h17: true, das: false, ls: false, pay: 1.5, peek: true, rsa: false, pen: 0.6, seen: 'You cannot double after a split. Some downtown and locals casinos use this rule.' },
    { id: 'strip65', name: 'Low limit 6 to 5 shoe', decks: 6, h17: true, das: true, ls: false, pay: 1.2, peek: true, rsa: false, pen: 0.75, seen: 'Very common at low limits on the Strip. The strategy is the same, but the payout costs you a lot.' },
    { id: 'sd65', name: 'Single deck 6 to 5', decks: 1, h17: true, das: false, ls: false, pay: 1.2, peek: true, rsa: false, pen: 0.55, seen: 'It looks like a good game because it has one deck. The payout makes it a bad one.' },
    { id: 'eight', name: 'Eight deck', decks: 8, h17: true, das: true, ls: true, pay: 1.5, peek: true, rsa: false, pen: 0.8, seen: 'Common in Atlantic City, regional casinos and some Strip shoes.' },
    { id: 'eights17', name: 'Eight deck, stand on soft 17', decks: 8, h17: false, das: true, ls: true, pay: 1.5, peek: true, rsa: false, pen: 0.8, seen: 'The better Atlantic City game.' },
    { id: 'euro', name: 'European, no hole card', decks: 6, h17: false, das: true, ls: false, pay: 1.5, peek: false, rsa: false, pen: 0.75, seen: 'The dealer takes the second card last. A dealer blackjack takes your doubles and splits.' },
  ];
  BJ.table = id => BJ.TABLES.find(t => t.id === id);
  BJ.normRules = r => {
    const o = Object.assign({}, BJ.TABLES[0], r);
    if (!o.peek) { o.ls = false; if (o.decks === 1) o.decks = 2; }
    return o;
  };
  BJ.ruleText = r => [r.decks === 1 ? '1 deck' : r.decks + ' decks', 'dealer ' + (r.h17 ? 'hits' : 'stands on') + ' soft 17', r.das ? 'double after split' : 'no double after split', r.ls ? 'late surrender' : 'no surrender', 'blackjack pays ' + BJ.payText(r)].concat(r.peek ? [] : 'no hole card').join(', ');
  BJ.ruleTag = r => `${r.decks}D ${r.h17 ? 'H17' : 'S17'} ${r.das ? 'DAS' : 'no DAS'}${r.ls ? ' LS' : ''}${r.peek ? '' : ' ENHC'}`;
  BJ.payText = r => r.pay === 1.5 ? '3\u00a0to\u00a02' : r.pay === 1.2 ? '6\u00a0to\u00a05' : 'even money'; // The spaces keep a payout on one line.

  // ---------- Strategy ----------
  const evKey = r => `${r.decks}${r.h17 ? 'H' : 'S'}${r.peek ? 'P' : 'N'}`;
  const NAMES = BJ.ACTIONS = { H: 'Hit', S: 'Stand', D: 'Double', P: 'Split', R: 'Surrender' };
  // Expected value of each play. row: 'h16', 's18' or 'p8' ('p1' is a pair of aces). up: 1..10.
  BJ.evs = (r, row, up) => {
    const T = g.BJ_EV[evKey(r)], k = row[0], n = +row.slice(1), i = up - 1;
    let e;
    if (k === 'p') e = T.pair[n][i];
    else if (k === 's') e = n === 12 ? T.pair[1][i] : T.soft[n][i];
    else e = n >= 20 ? T.pair[10][i] : n === 4 ? T.pair[2][i] : T.hard[n][i];
    const o = { S: e[0], H: e[1], D: e[2] };
    if (k === 'p') o.P = n === 1 && r.rsa ? e[5] : e[r.das ? 4 : 3];
    if (r.ls) o.R = -0.5;
    return o;
  };
  // Chart code for a cell: H, S, Dh, Ds, P, Rh, Rs, Rp.
  const memo = new Map();
  BJ.code = (r, row, up) => {
    const id = evKey(r) + r.das + r.ls + r.rsa + row + up;
    if (memo.has(id)) return memo.get(id);
    const e = BJ.evs(r, row, up), n = +row.slice(1);
    const hs = e.H > e.S ? 'H' : 'S';
    let best = hs;
    if (!(row[0] === 'h' && n > 17)) {
      if (e.D > e[best]) best = 'D';
      if (e.P !== undefined && e.P > e[best]) best = 'P';
    }
    let c = best === 'D' ? 'D' + hs.toLowerCase() : best;
    if (e.R !== undefined && e.R > e[best]) c = 'R' + best.toLowerCase();
    memo.set(id, c);
    return c;
  };
  BJ.rowOf = (cards, canSplit) => {
    if (cards.length === 2 && canSplit && cv(cards[0]) === cv(cards[1])) return 'p' + cv(cards[0]);
    const h = BJ.hand(cards);
    return (h.soft ? 's' : 'h') + h.t;
  };
  // Turn a chart code into a play that the table permits now.
  BJ.resolve = (code, legal) => {
    if (code[0] === 'R') return legal.R ? 'R' : BJ.resolve(code[1].toUpperCase(), legal);
    if (code[0] === 'D') return legal.D ? 'D' : code[1].toUpperCase();
    return code;
  };
  BJ.basic = (r, cards, up, legal) => {
    const row = BJ.rowOf(cards, legal.P);
    const n = +row.slice(1);
    if (row[0] !== 'p' && n >= 20) return { row, code: 'S', act: 'S' };
    if (row === 'h4' || row === 's12') return { row, code: 'H', act: 'H' };
    const code = BJ.code(r, row, up);
    return { row, code, act: BJ.resolve(code, legal) };
  };
  BJ.rowName = row => {
    const n = +row.slice(1);
    if (row[0] === 'h') return 'hard ' + n;
    if (row[0] === 's') return n === 21 ? 'soft 21' : `soft ${n} (ace and ${n - 11})`;
    return n === 1 ? 'a pair of aces' : n === 10 ? 'a pair of tens' : `a pair of ${n}s`;
  };
  BJ.rowShort = row => { const n = +row.slice(1); return row[0] === 'h' ? String(n) : row[0] === 's' ? 'A,' + (n - 11) : BJ.upShort(n) + ',' + BJ.upShort(n); };
  BJ.HARD = [17, 16, 15, 14, 13, 12, 11, 10, 9, 8].map(n => 'h' + n);
  BJ.SOFT = [20, 19, 18, 17, 16, 15, 14, 13].map(n => 's' + n);
  BJ.PAIR = [1, 10, 9, 8, 7, 6, 5, 4, 3, 2].map(n => 'p' + n);

  // House edge before the cut card effect, from the same expected values.
  BJ.edge = r => {
    const sh = Array(11).fill(4 * r.decks); sh[10] = 16 * r.decks;
    let N = 52 * r.decks, ev = 0;
    for (let u = 1; u <= 10; u++) {
      const pu = sh[u] / N; sh[u]--;
      for (let a = 1; a <= 10; a++) for (let b = a; b <= 10; b++) {
        const w = a === b ? sh[a] * (sh[a] - 1) : 2 * sh[a] * sh[b];
        const p = pu * w / ((N - 1) * (N - 2)); if (p <= 0) continue;
        sh[a]--; sh[b]--;
        const need = u === 1 ? 10 : u === 10 ? 1 : 0, pd = need ? sh[need] / (N - 3) : 0;
        sh[a]++; sh[b]++;
        if (a === 1 && b === 10) { ev += p * (1 - pd) * r.pay; continue; }
        const row = a === b ? 'p' + a : a === 1 ? 's' + (b + 11) : 'h' + (a + b);
        const e = BJ.evs(r, row, u), act = BJ.basic(r, [{ r: a, s: 0 }, { r: b, s: 0 }], u, { D: 1, P: 1, R: r.ls }).act;
        ev += p * (r.peek ? (1 - pd) * e[act] - pd : e[act]);
      }
      sh[u]++;
    }
    return -ev;
  };

  // ---------- Counting ----------
  // Index plays: use `act` when the true count is `at` or higher. Otherwise use basic strategy.
  const DEV = [
    ['ins', 1, 'I', 3, 3], ['h16', 10, 'S', 0, 0], ['h15', 10, 'S', 4, 4], ['p10', 5, 'P', 5, 5], ['p10', 6, 'P', 4, 4],
    ['h10', 10, 'D', 4, 4], ['h12', 3, 'S', 2, 2], ['h12', 2, 'S', 3, 3], ['h11', 1, 'D', 1, null], ['h9', 2, 'D', 1, 1],
    ['h10', 1, 'D', 4, 3], ['h9', 7, 'D', 3, 3], ['h16', 9, 'S', 5, 5], ['h13', 2, 'S', -1, -1], ['h12', 4, 'S', 0, 0],
    ['h12', 5, 'S', -2, -2], ['h12', 6, 'S', -1, -3], ['h13', 3, 'S', -2, -2],
  ];
  const FAB = [['h14', 10, 'R', 3, 3], ['h15', 10, 'R', 0, 0], ['h15', 9, 'R', 2, 2], ['h15', 1, 'R', 1, -1]];
  const mk = set => ([row, up, act, s17, h17]) => ({ row, up, act, set, s17, h17 });
  BJ.DEVS = DEV.map(mk('i18')).concat(FAB.map(mk('fab4')));
  BJ.devsFor = r => BJ.DEVS.map(d => Object.assign({ at: r.h17 ? d.h17 : d.s17 }, d)).filter(d => d.at !== null && (d.set !== 'fab4' || r.ls))
    // In some games the play is already basic strategy (for example 9 against 2 with two decks).
    .filter(d => d.act === 'I' || d.at < 0 || d.act === 'S' && d.at === 0 || d.act === 'R' || BJ.code(r, d.row, d.up)[0] !== d.act);
  // The play below the index: normally basic strategy, or a hit when the index is negative.
  BJ.below = (r, d) => {
    if (d.act === 'I') return 'N';
    const nols = Object.assign({}, r, { ls: false });
    const c = BJ.code(nols, d.row, d.up)[0];
    return c === d.act ? 'H' : c;
  };
  BJ.trueCount = (rc, decksLeft) => Math.floor(rc / decksLeft + 1e-9);
  BJ.halfDecks = cards => Math.max(0.5, Math.round(cards / 26) / 2);
  BJ.withCount = (r, cards, up, legal, tc) => {
    const b = BJ.basic(r, cards, up, legal);
    const ds = BJ.devsFor(r).filter(d => d.row === b.row && d.up === up && (d.act !== 'D' || legal.D) && (d.act !== 'R' || legal.R) && (d.act !== 'P' || legal.P));
    ds.sort((a, c) => (c.act === 'R') - (a.act === 'R'));
    for (const d of ds) {
      if (b.act === 'R' && d.act !== 'R') continue;
      if (tc >= d.at) return Object.assign({}, b, { act: d.act, dev: d });
      if (d.at <= 0 && b.act === d.act) return Object.assign({}, b, { act: BJ.below(r, d), dev: d });
    }
    return b;
  };
  // Bet ramps in units, by true count.
  BJ.RAMPS = { shoe: [1, 1, 4, 8, 12], pitch: [1, 1, 2, 4, 6] };
  BJ.rampFor = r => r.decks <= 2 ? BJ.RAMPS.pitch : BJ.RAMPS.shoe;
  BJ.units = (r, tc) => BJ.rampFor(r)[Math.max(0, Math.min(4, tc))];

  // ---------- Shoe and round ----------
  BJ.newShoe = decks => { const a = []; for (let d = 0; d < decks; d++) for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) a.push({ r, s }); return BJ.shuffle(a); };

  BJ.Game = class {
    // before and after are the simulated players who act before and after you. See players.js.
    constructor(rules) { this.r = BJ.normRules(rules); this.before = []; this.after = []; this.shuffle(); this.phase = 'bet'; }
    get bots() { return this.before.concat(this.after); }
    shuffle() { this.shoe = BJ.newShoe(this.r.decks); this.size = this.shoe.length; this.cut = Math.round(this.size * (1 - this.r.pen)); this.rc = 0; this.shuffled = true; }
    get mustShuffle() { return this.shoe.length <= this.cut; }
    get decksLeft() { return BJ.halfDecks(this.shoe.length); }
    get tc() { return BJ.trueCount(this.rc, this.decksLeft); }
    draw(hidden) { const c = this.shoe.pop(); if (!hidden) this.rc += BJ.tag(c); return c; }
    get up() { return cv(this.dealer[0]); }
    get hand() { return this.hands[this.active]; }

    deal(bet) {
      this.shuffled = false;
      if (this.mustShuffle) this.shuffle();
      this.tcAtBet = this.tc; this.net = 0; this.ins = 0; this.holeShown = false;
      for (const b of this.bots) { b.hands = [{ cards: [], bet: b.bet }]; b.acts = []; b.ins = 0; }
      const me = { cards: [], bet, dbl: false, done: false };
      this.hands = [me]; this.active = 0; this.dealer = [];
      for (let k = 0; k < 2; k++) {
        for (const b of this.before) b.hands[0].cards.push(this.draw());
        me.cards.push(this.draw());
        for (const b of this.after) b.hands[0].cards.push(this.draw());
        if (k === 0) this.dealer.push(this.draw());
        else if (this.r.peek) this.dealer.push(this.draw(true));
      }
      for (const b of this.bots) b.first = b.hands[0].cards.slice();
      if (this.up === 1) { this.phase = 'insurance'; return this; }
      return this.afterInsurance(false);
    }
    afterInsurance(take) {
      if (take) this.ins = this.hands[0].bet / 2;
      if (this.up === 1) for (const b of this.bots) if (b.insures(this)) b.ins = b.bet / 2;
      if (this.r.peek && BJ.isBJ(this.dealer)) { this.reveal(); this.settle(); return this; }
      this.phase = 'play';
      for (const b of this.before) this.playBot(b);
      if (BJ.isBJ(this.hands[0].cards)) this.hands[0].done = true;
      this.advance();
      return this;
    }
    playBot(b) {
      const hs = b.hands;
      if (BJ.isBJ(hs[0].cards)) return;
      for (let i = 0; i < hs.length; i++) {
        const h = hs[i];
        if (h.cards.length === 1) h.cards.push(this.draw());
        while (BJ.hand(h.cards).t < 21 && !h.aces) {
          const two = h.cards.length === 2, first = hs.length === 1;
          const legal = { H: true, S: true, D: two && (first || this.r.das), P: two && cv(h.cards[0]) === cv(h.cards[1]) && hs.length < 4, R: two && first && this.r.ls };
          const a = b.play(h.cards, this.up, legal, this);
          b.acts.push(a);
          if (a === 'S') break;
          if (a === 'R') { h.sur = true; break; }
          if (a === 'P') { const c = h.cards.pop(), n = { cards: [c], bet: h.bet, split: true }; h.split = true; h.aces = n.aces = c.r === 1; hs.push(n); h.cards.push(this.draw()); continue; }
          h.cards.push(this.draw());
          if (a === 'D') { h.bet *= 2; break; }
        }
      }
    }
    legal() {
      const h = this.hand; if (this.phase !== 'play' || !h || h.done) return {};
      const two = h.cards.length === 2, first = this.hands.length === 1;
      return {
        H: !h.aces, S: true,
        D: two && !h.aces && (first || this.r.das),
        P: two && cv(h.cards[0]) === cv(h.cards[1]) && this.hands.length < 4 && (!h.aces || this.r.rsa),
        R: two && first && this.r.ls,
      };
    }
    act(a) {
      const h = this.hand;
      if (!this.legal()[a]) throw new Error('Play not permitted: ' + a);
      if (a === 'S') h.done = true;
      else if (a === 'H') h.cards.push(this.draw());
      else if (a === 'D') { h.dbl = true; h.bet *= 2; h.cards.push(this.draw()); h.done = true; }
      else if (a === 'R') { h.sur = true; h.done = true; }
      else if (a === 'P') {
        const c = h.cards.pop(), aces = c.r === 1, n = { cards: [c], bet: h.bet, dbl: false, done: false, split: true, aces };
        h.split = true; h.aces = aces;
        this.hands.splice(this.active + 1, 0, n);
        h.cards.push(this.draw());
      }
      this.advance();
      return this;
    }
    advance() {
      while (this.active < this.hands.length) {
        const h = this.hands[this.active];
        if (h.cards.length === 1) h.cards.push(this.draw());
        if (!h.done && BJ.hand(h.cards).t >= 21) h.done = true;
        if (!h.done && h.aces && !(this.r.rsa && h.cards[1].r === 1 && this.hands.length < 4)) h.done = true;
        if (!h.done) return;
        this.active++;
      }
      this.active = this.hands.length - 1;
      for (const b of this.after) this.playBot(b);
      this.reveal();
      const live = [this.hands, ...this.bots.map(b => b.hands)].some(hs => hs.some(h => !h.sur && BJ.hand(h.cards).t <= 21 && !(BJ.isBJ(h.cards) && !h.split)));
      if (live) for (;;) {
        const d = BJ.hand(this.dealer);
        if (d.t > 17 || (d.t === 17 && !(d.soft && this.r.h17))) break;
        this.dealer.push(this.draw());
      }
      this.settle();
    }
    reveal() {
      if (this.holeShown) return;
      this.holeShown = true;
      if (this.dealer.length === 1) this.dealer.push(this.draw()); else this.rc += BJ.tag(this.dealer[1]);
    }
    settle() {
      const d = BJ.hand(this.dealer).t, dBJ = BJ.isBJ(this.dealer);
      const pay = (hands, ins) => {
        let net = ins ? (dBJ ? ins * 2 : -ins) : 0;
        for (const h of hands) {
          const t = BJ.hand(h.cards).t, bj = BJ.isBJ(h.cards) && !h.split;
          let w;
          if (h.sur) w = ['surrender', -0.5];
          else if (bj) w = dBJ ? ['push', 0] : ['blackjack', this.r.pay];
          else if (t > 21) w = ['bust', -1];
          else if (dBJ) w = ['lose', -1];
          else if (d > 21) w = ['dealer bust', 1];
          else w = t > d ? ['win', 1] : t < d ? ['lose', -1] : ['push', 0];
          h.result = w[0]; h.net = w[1] * h.bet; net += h.net;
        }
        return net;
      };
      this.net = pay(this.hands, this.ins);
      for (const b of this.bots) { b.net = pay(b.hands, b.ins); b.bank += b.net; b.total += b.net; b.rounds++; }
      this.phase = 'done';
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
