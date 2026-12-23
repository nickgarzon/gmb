// Simulated players for the live table. Each one follows a typical playing style, and joins and leaves at random.
(function (g) {
  'use strict';
  const BJ = g.BJ, { rnd, pick } = BJ, chance = p => BJ.random() < p;
  const up2 = (r, cards, up, legal) => BJ.basic(r, cards, up, legal).act;
  const flat = b => b.unit;

  // text: shown at the table. note: shown in the session report. stay: average number of hands before the player leaves.
  const STYLES = BJ.STYLES = {
    book: { name: 'By the book', w: 5, stay: 45, text: 'Plays basic strategy', note: 'Followed the chart on almost every hand.', bet: flat, play: (b, c, up, l, G) => up2(G.r, c, up, l) },
    safe: { name: 'Cautious', w: 4, stay: 40, text: 'Never risks a bust', note: 'Stands on every hard 12 or more, so the dealer gets too many easy wins.', bet: flat,
      play: (b, c, up, l, G) => { const h = BJ.hand(c); if (l.P && c[0].r === 1) return 'P'; if (!h.soft && h.t >= 12) return 'S'; if (h.soft) return h.t >= 18 ? 'S' : 'H'; return h.t === 11 && l.D && up !== 1 ? 'D' : 'H'; } },
    hunch: { name: 'Hunch player', w: 4, stay: 25, text: 'Goes with a feeling', note: 'Changes plays and bets on a feeling. Some hunches win, but the average cost is high.',
      bet: b => b.unit * pick([1, 1, 1, 2, 2, 3]), ins: () => chance(0.4),
      play: (b, c, up, l, G) => { const a = up2(G.r, c, up, l), t = BJ.hand(c).t; if (!chance(0.25)) return a; if (t >= 18) return 'S'; if (t <= 11) return l.D && t >= 9 ? 'D' : 'H'; return a === 'S' ? 'H' : 'S'; } },
    mimic: { name: 'Plays like the dealer', w: 3, stay: 30, text: 'Hits to 17, then stands', note: 'Copies the dealer: no doubles, no splits. That gives the house an edge of more than 5%.', bet: flat,
      play: (b, c) => BJ.hand(c).t >= 17 ? 'S' : 'H' },
    bold: { name: 'High energy', w: 3, stay: 18, text: 'Doubles bets after a loss', note: 'Doubles the bet after each loss and splits tens. Large swings, same bad average.',
      bet: b => b.net < 0 ? Math.min(b.last * 2, b.unit * 16) : b.unit,
      play: (b, c, up, l, G) => { const h = BJ.hand(c); if (l.P && (c[0].r >= 10 ? up <= 6 && up > 1 : c[0].r !== 5)) return 'P'; if (l.D && !h.soft && h.t >= 9 && h.t <= 11) return 'D'; const a = up2(G.r, c, up, l); return a === 'R' ? 'H' : a; } },
    new: { name: 'First timer', w: 4, stay: 22, text: 'Still learns the game', note: 'Stands on soft hands, takes insurance and misses doubles.', bet: flat, ins: () => true,
      play: (b, c, up, l, G) => { const h = BJ.hand(c); if (h.soft && h.t >= 16) return 'S'; if (h.t === 16 && up >= 7) return 'S'; const a = up2(G.r, c, up, l); return a === 'D' && h.t !== 11 ? (h.soft || h.t < 12 ? 'H' : 'S') : a === 'R' ? 'H' : a; } },
    count: { name: 'Quiet counter', w: 1, stay: 40, text: 'Watches every card', note: 'Raised the bet only when the true count was +2 or higher, and left when the shoe went cold.',
      bet: (b, G) => b.unit * Math.min(8, BJ.units(G.r, G.tc)), ins: (b, G) => G.tc >= 3, leave: G => G.tc <= -2 && G.shoe.length > G.cut + 52,
      play: (b, c, up, l, G) => BJ.withCount(G.r, c, up, l, G.tc).act },
  };
  const KEYS = Object.keys(STYLES);
  const NAMES = BJ.NAMES = ['Marta', 'Dev', 'Lou', 'Priya', 'Hank', 'Sam', 'Yuki', 'Rosa', 'Theo', 'Gwen', 'Omar', 'Kit', 'Bea', 'Ivan', 'Nell', 'Cruz', 'Ada', 'Finn', 'Joss', 'Wen', 'Tariq', 'Opal', 'Remy', 'Vera'];

  const Bot = BJ.Bot = class {
    constructor(o) { Object.assign(this, { name: 'Player', style: 'book', seat: 0, unit: 15, bank: 600, buy: 600, stay: 30, rounds: 0, total: 0, net: 0, last: 0, dec: 0, ok: 0, hands: [], acts: [], ins: 0 }, o); }
    get kind() { return STYLES[this.style]; }
    place(G) { this.bet = this.last = Math.max(5, Math.min(Math.round(this.kind.bet(this, G) / 5) * 5, Math.floor(this.bank / 5) * 5)); }
    insures(G) { return this.kind.ins ? this.kind.ins(this, G) : false; }
    play(cards, up, legal, G) {
      const a = this.kind.play(this, cards, up, legal, G), best = BJ.basic(G.r, cards, up, legal).act;
      this.dec++; if (a === best) this.ok++;
      return legal[a] ? a : 'H';
    }
    save() { const { name, style, seat, unit, bank, buy, stay, rounds, total, net, last, dec, ok } = this; return { name, style, seat, unit, bank, buy, stay, rounds, total, net, last, dec, ok }; }
  };

  // The people around you. seats = how many other seats exist, mine = your place in the dealing order.
  BJ.Crowd = class {
    constructor(G, o) { this.G = G; this.seats = o.seats || 5; this.mine = o.mine === undefined ? 2 : o.mine; this.min = o.min || 15; this.busy = o.busy === undefined ? 1 : o.busy; this.bots = []; this.gone = []; this.news = []; }
    // Two levels of traffic: a quiet table has 0 to 2 other players, a busy one has 2 to 5.
    get target() { return this.busy === 2 ? 4 : this.busy === 1 ? 2 : 0; }
    seat() { this.G.before = this.bots.filter(b => b.seat < this.mine).sort((a, b) => a.seat - b.seat); this.G.after = this.bots.filter(b => b.seat > this.mine).sort((a, b) => a.seat - b.seat); }
    free() { const out = []; for (let i = 0; i <= this.seats; i++) if (i !== this.mine && !this.bots.some(b => b.seat === i)) out.push(i); return out; }
    join(style) {
      const f = this.free(); if (!f.length) return null;
      const used = this.bots.map(b => b.name).concat(this.gone.slice(-8).map(b => b.name)), left = NAMES.filter(n => !used.includes(n));
      const taken = this.bots.map(b => b.style), st = style || BJ.weighted(KEYS, k => STYLES[k].w * (taken.includes(k) ? 0.3 : 1));
      const unit = this.min * pick([1, 1, 1, 2, 3]), buy = unit * pick([10, 15, 20, 30]);
      // Length of stay: between one third and two times the average for the style.
      const b = new Bot({ name: pick(left.length ? left : NAMES), style: st, seat: pick(f), unit, bank: buy, buy, stay: Math.max(4, Math.round(STYLES[st].stay * (0.33 + BJ.random() * 1.67))) });
      this.bots.push(b); return b;
    }
    fill() { for (let i = 0; i < this.target; i++) { const b = this.join(); if (b) b.stay = Math.max(3, Math.round(b.stay * BJ.random())); } this.seat(); }
    leave(b, why) { this.bots = this.bots.filter(x => x !== b); this.gone.push(b); this.news.push(why); }
    // Call between hands: some players leave, and new ones sit down.
    turn() {
      this.news = [];
      if (this.busy) {
        for (const b of this.bots.slice()) {
          if (b.bank < this.min) this.leave(b, `${b.name} is out of chips and leaves.`);
          else if (b.kind.leave && b.rounds > 3 && b.kind.leave(this.G)) this.leave(b, `${b.name} picks up the chips and walks away.`);
          else if (b.rounds >= b.stay) this.leave(b, b.total >= 0 ? `${b.name} colors up ${b.total ? '$' + Math.round(b.total) + ' ahead' : 'even'} and leaves.` : `${b.name} calls it a night.`);
        }
        const gap = this.target - this.bots.length, p = gap > 0 ? 0.12 * gap : gap === 0 ? 0.03 : 0.01;
        if (chance(p)) { const b = this.join(); if (b) this.news.push(`${b.name} sits down with $${b.buy}.`); }
      }
      this.seat();
      return this.news;
    }
    bet() { for (const b of this.bots) b.place(this.G); }
    all() { return this.gone.concat(this.bots).filter(b => b.rounds > 0); }
  };

  // ---------- Save and restore a free play session between hands ----------
  const AB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  BJ.packShoe = shoe => shoe.map(c => AB[c.s * 13 + c.r - 1]).join('');
  BJ.openShoe = t => Array.from(t, ch => { const i = AB.indexOf(ch); return { r: i % 13 + 1, s: Math.floor(i / 13) }; });
  const n = (x, d) => typeof x === 'number' && isFinite(x) ? x : d;
  const bot = b => b && STYLES[b.style] && NAMES.includes(b.name) ? { name: b.name, style: b.style, seat: Math.max(0, Math.min(6, n(b.seat, 0) | 0)), unit: Math.max(5, n(b.unit, 15)), bank: n(b.bank, 0), buy: n(b.buy, 0), stay: n(b.stay, 20), rounds: n(b.rounds, 0), total: n(b.total, 0), net: n(b.net, 0), last: n(b.last, 0), dec: n(b.dec, 0), ok: n(b.ok, 0) } : null;
  BJ.cleanFree = f => {
    if (!f || typeof f !== 'object' || typeof f.shoe !== 'string' || !/^[A-Za-z]{20,416}$/.test(f.shoe) || !f.rules) return null;
    const r = f.rules, list = a => (Array.isArray(a) ? a : []).slice(-60).map(bot).filter(Boolean);
    return {
      rules: { id: BJ.table(r.id) ? r.id : 'custom', name: BJ.table(r.id) ? BJ.table(r.id).name : 'My table', decks: [1, 2, 6, 8].includes(r.decks) ? r.decks : 6, h17: !!r.h17, das: !!r.das, ls: !!r.ls, rsa: !!r.rsa, peek: r.peek !== false, pay: [1.5, 1.2, 1].includes(r.pay) ? r.pay : 1.5, pen: Math.min(0.9, Math.max(0.4, n(r.pen, 0.75))) },
      shoe: f.shoe, rc: n(f.rc, 0), min: n(f.min, 15), busy: [0, 1, 2].includes(f.busy) ? f.busy : 1, target: n(f.target, 160), about: n(f.about, n(f.target, 160)), hands: n(f.hands, 0), bank: n(f.bank, 600), buy: n(f.buy, 600), bet: n(f.bet, 15), dec: n(f.dec, 0), ok: n(f.ok, 0), cost: n(f.cost, 0), sec: n(f.sec, 0),
      hist: (Array.isArray(f.hist) ? f.hist : []).slice(-400).map(x => n(x, 0)), miss: (Array.isArray(f.miss) ? f.miss : []).filter(k => typeof k === 'string' && /^c\|[hsp]\d+\|\d+\|[A-Z][a-z]?$/.test(k)).slice(-200), bots: list(f.bots), gone: list(f.gone),
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
